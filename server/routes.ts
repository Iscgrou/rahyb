import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer } from "ws";
import { storage } from "./storage";
import { RAHYABEngine } from "./services/rahyab-engine";
import { insertQuerySchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  const wss = new WebSocketServer({ 
    server: httpServer,
    path: '/ws/rahyab'
  });
  const rahyabEngine = new RAHYABEngine();

  // WebSocket for real-time processing updates with heartbeat
  wss.on('connection', (ws) => {
    console.log('Client connected to RAH-YAB processing stream');
    
    // Add heartbeat properties to the WebSocket
    (ws as any).isAlive = true;
    
    // Handle pong responses
    ws.on('pong', () => {
      (ws as any).isAlive = true;
    });
    
    // Handle client messages (including ping responses)
    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        if (data.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong' }));
        }
      } catch (error) {
        // Ignore invalid messages
      }
    });
    
    ws.on('close', () => {
      console.log('Client disconnected from processing stream');
    });
    
    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  });

  // Heartbeat interval to detect and clean up stale connections
  const heartbeatInterval = setInterval(() => {
    wss.clients.forEach((ws) => {
      if ((ws as any).isAlive === false) {
        console.log('Terminating stale WebSocket connection');
        return ws.terminate();
      }
      
      // Mark as potentially stale and send ping
      (ws as any).isAlive = false;
      ws.ping();
    });
  }, 30000); // 30 seconds

  // Clean up heartbeat interval on server shutdown
  process.on('SIGTERM', () => {
    clearInterval(heartbeatInterval);
  });

  // Broadcast processing updates to all connected clients
  const broadcastUpdate = (data: any) => {
    wss.clients.forEach(client => {
      if (client.readyState === client.OPEN) {
        client.send(JSON.stringify(data));
      }
    });
  };

  // Submit new query for processing
  app.post("/api/queries", async (req, res) => {
    try {
      const validatedData = insertQuerySchema.parse(req.body);
      
      // Create query record
      const query = await storage.createQuery(validatedData);
      
      // Start processing asynchronously
      processQueryAsync(query.id, validatedData, broadcastUpdate);
      
      res.json({ queryId: query.id, status: 'processing_started' });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Validation failed', details: error.errors });
      } else {
        res.status(500).json({ error: 'Failed to create query' });
      }
    }
  });

  // Get query status and results
  app.get("/api/queries/:queryId", async (req, res) => {
    try {
      const query = await storage.getQuery(req.params.queryId);
      if (!query) {
        return res.status(404).json({ error: 'Query not found' });
      }

      const result = await storage.getQueryResult(req.params.queryId);
      const sources = await storage.getQuerySources(req.params.queryId);

      res.json({
        query,
        result,
        sources,
        processingPhases: result?.processingPhases || []
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch query data' });
    }
  });

  // Get all queries for a user (if user system is implemented)
  app.get("/api/queries", async (req, res) => {
    try {
      const queries = await storage.getAllQueries();
      res.json(queries);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch queries' });
    }
  });

  // Get live processing status
  app.get("/api/processing/status/:queryId", async (req, res) => {
    try {
      const phases = rahyabEngine.getProcessingStatus();
      const sources = rahyabEngine.getFoundSources();
      
      res.json({
        phases,
        sources,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to get processing status' });
    }
  });

  // Export results as JSON
  app.get("/api/queries/:queryId/export/json", async (req, res) => {
    try {
      const result = await storage.getQueryResult(req.params.queryId);
      if (!result) {
        return res.status(404).json({ error: 'Query result not found' });
      }

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename=rahyab-result-${req.params.queryId}.json`);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Failed to export JSON' });
    }
  });

  // Export results as XML
  app.get("/api/queries/:queryId/export/xml", async (req, res) => {
    try {
      const result = await storage.getQueryResult(req.params.queryId);
      if (!result) {
        return res.status(404).json({ error: 'Query result not found' });
      }

      const xml = jsonToXml(result);
      res.setHeader('Content-Type', 'application/xml');
      res.setHeader('Content-Disposition', `attachment; filename=rahyab-result-${req.params.queryId}.xml`);
      res.send(xml);
    } catch (error) {
      res.status(500).json({ error: 'Failed to export XML' });
    }
  });

  // Async query processing function
  async function processQueryAsync(queryId: string, queryData: any, broadcastUpdate: (data: any) => void) {
    try {
      await storage.updateQueryStatus(queryId, 'processing');
      
      const { result, phases, sources } = await rahyabEngine.processQuery(
        queryData.content,
        {
          searchLevel: queryData.searchLevel,
          adversarialMode: queryData.adversarialMode,
          deepSearch: queryData.deepSearch
        }
      );

      // Save results
      await storage.createQueryResult(queryId, {
        executiveSummary: result.executiveSummary,
        engineeredSolution: result.engineeredSolution,
        evidenceDossier: result.evidenceDossier,
        redTeamAnalysis: result.redTeamAnalysis,
        visualData: result.visualData,
        processingPhases: phases
      });

      // Save sources
      for (const source of sources) {
        await storage.createSource({
          queryId,
          url: source.url,
          title: source.title,
          summary: source.summary,
          relevanceScore: 8, // Default relevance score
          isVerified: true
        });
      }

      await storage.updateQueryStatus(queryId, 'completed');
      
      // Broadcast completion
      broadcastUpdate({
        type: 'processing_complete',
        queryId,
        result
      });

    } catch (error) {
      console.error('Query processing failed:', error);
      await storage.updateQueryStatus(queryId, 'failed');
      
      broadcastUpdate({
        type: 'processing_failed',
        queryId,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  // Simple JSON to XML converter
  function jsonToXml(obj: any, rootName = 'rahyab-result'): string {
    const xmlContent = objectToXml(obj);
    return `<?xml version="1.0" encoding="UTF-8"?>\n<${rootName}>\n${xmlContent}</${rootName}>`;
  }

  function objectToXml(obj: any, indent = '  '): string {
    let xml = '';
    
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        const value = obj[key];
        
        if (Array.isArray(value)) {
          xml += `${indent}<${key}>\n`;
          value.forEach(item => {
            xml += `${indent}  <item>\n`;
            xml += objectToXml(item, indent + '    ');
            xml += `${indent}  </item>\n`;
          });
          xml += `${indent}</${key}>\n`;
        } else if (typeof value === 'object' && value !== null) {
          xml += `${indent}<${key}>\n`;
          xml += objectToXml(value, indent + '  ');
          xml += `${indent}</${key}>\n`;
        } else {
          xml += `${indent}<${key}>${String(value)}</${key}>\n`;
        }
      }
    }
    
    return xml;
  }

  return httpServer;
}
