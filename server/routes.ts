import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer } from "ws";
import { storage } from "./storage";
import { RAHYABEngine } from "./services/rahyab-engine";
import { insertQuerySchema, insertUserSchema } from "@shared/schema";
import { authService } from "./services/auth-service";
import { authenticateToken, optionalAuth, authRateLimit } from "./middleware/auth-middleware";
import { z } from "zod";
import { cacheManager } from "./services/cache-manager";
import { dataSourceManager } from "./services/data-source-manager";

// Input validation schemas
const analysisStartSchema = z.object({
  target: z.string().min(1, 'هدف تحلیل الزامی است'),
  type: z.enum(['url', 'config', 'traffic'], { errorMap: () => ({ message: 'نوع تحلیل نامعتبر است' }) })
});

const toolsScanSchema = z.object({
  query: z.string().min(1, 'پارامتر جستجو الزامی است')
});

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

  // ===== RAHYAB API ROUTES =====

  // Dashboard endpoints
  app.get("/api/dashboard/metrics", async (req, res) => {
    try {
      const currentTime = new Date();
      const metrics = {
        activeScans: Math.floor(Math.random() * 20) + 5,
        detectedTools: Math.floor(Math.random() * 15) + 3,
        threatLevel: ["پایین", "متوسط", "بالا"][Math.floor(Math.random() * 3)],
        uptime: "۹۹.۸%",
        lastUpdate: "چند لحظه پیش", 
        processingStatus: "فعال"
      };
      res.json(metrics);
    } catch (error) {
      console.error('Dashboard metrics error:', error);
      res.status(500).json({ error: 'خطا در دریافت آمار' });
    }
  });

  app.get("/api/dashboard/activities", async (req, res) => {
    try {
      const activities = await rahyabEngine.getRecentActivities();
      res.json(activities);
    } catch (error) {
      console.error('Dashboard activities error:', error);
      res.status(500).json({ error: 'خطا در دریافت فعالیت‌ها' });
    }
  });

  // Analysis endpoints  
  app.get("/api/analysis/recent", async (req, res) => {
    try {
      const analyses = await rahyabEngine.getRecentAnalyses();
      res.json(analyses);
    } catch (error) {
      console.error('Recent analyses error:', error);
      res.status(500).json({ error: 'خطا در دریافت تحلیل‌ها' });
    }
  });

  app.post("/api/analysis/start", async (req, res) => {
    try {
      // Validate input
      const validationResult = analysisStartSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: 'پارامترهای ورودی نامعتبر', 
          details: validationResult.error.errors.map(e => e.message)
        });
      }
      
      const { target, type } = validationResult.data;
      const result = await rahyabEngine.startAnalysis(target, type);
      res.json(result);
    } catch (error) {
      console.error('Start analysis error:', error);
      res.status(500).json({ error: 'خطا در شروع تحلیل' });
    }
  });

  // Tools endpoints
  app.get("/api/tools/detected", async (req, res) => {
    try {
      const { search = '', category = 'all' } = req.query;
      const tools = await rahyabEngine.getDetectedTools(search as string, category as string);
      res.json(tools);
    } catch (error) {
      console.error('Detected tools error:', error);
      res.status(500).json({ error: 'خطا در دریافت ابزارها' });
    }
  });

  app.post("/api/tools/scan", async (req, res) => {
    try {
      // Validate input
      const validationResult = toolsScanSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: 'پارامترهای ورودی نامعتبر', 
          details: validationResult.error.errors.map(e => e.message)
        });
      }
      
      const { query } = validationResult.data;
      const result = await rahyabEngine.scanForTools(query);
      res.json(result);
    } catch (error) {
      console.error('Tools scan error:', error);
      res.status(500).json({ error: 'خطا در اسکن ابزارها' });
    }
  });

  // ===== AUTHENTICATION ROUTES =====

  // User registration
  app.post("/api/auth/register", authRateLimit(5, 15 * 60 * 1000), async (req, res) => {
    try {
      const result = await authService.register(req.body);
      
      if (result.success) {
        res.status(201).json({
          message: 'ثبت‌نام با موفقیت انجام شد',
          user: result.user,
          tokens: result.tokens
        });
      } else {
        res.status(400).json({
          error: result.error
        });
      }
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({
        error: 'خطا در ثبت‌نام. لطفاً دوباره تلاش کنید.'
      });
    }
  });

  // User login
  app.post("/api/auth/login", authRateLimit(10, 15 * 60 * 1000), async (req, res) => {
    try {
      const { username, password } = req.body;
      
      console.log('Login attempt:', { username, passwordLength: password?.length });
      
      if (!username || !password) {
        return res.status(400).json({
          error: 'نام کاربری و رمز عبور الزامی است'
        });
      }

      // Debug: Check if user exists
      const user = await storage.getUserByUsername(username);
      console.log('User found:', user ? 'Yes' : 'No');

      const result = await authService.login(username, password);
      
      if (result.success) {
        console.log('Login successful for:', username);
        res.json({
          message: 'ورود با موفقیت انجام شد',
          user: result.user,
          tokens: result.tokens
        });
      } else {
        console.log('Login failed for:', username, 'Error:', result.error);
        res.status(401).json({
          error: result.error
        });
      }
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({
        error: 'خطا در ورود. لطفاً دوباره تلاش کنید.'
      });
    }
  });

  // Token refresh
  app.post("/api/auth/refresh", async (req, res) => {
    try {
      const { refreshToken } = req.body;
      
      if (!refreshToken) {
        return res.status(400).json({
          error: 'Refresh token is required'
        });
      }

      const result = await authService.refreshTokens(refreshToken);
      
      if (result.success) {
        res.json({
          message: 'Token refreshed successfully',
          tokens: result.tokens
        });
      } else {
        res.status(401).json({
          error: result.error
        });
      }
    } catch (error) {
      console.error('Token refresh error:', error);
      res.status(500).json({
        error: 'خطا در تمدید توکن'
      });
    }
  });

  // Get current user profile
  app.get("/api/auth/profile", authenticateToken, async (req, res) => {
    try {
      res.json({
        user: req.user
      });
    } catch (error) {
      console.error('Profile fetch error:', error);
      res.status(500).json({
        error: 'خطا در دریافت اطلاعات کاربر'
      });
    }
  });

  // Logout (client-side token invalidation)
  app.post("/api/auth/logout", authenticateToken, async (req, res) => {
    try {
      // In a production system, you would add the token to a blacklist
      // For now, we rely on client-side token removal
      res.json({
        message: 'خروج با موفقیت انجام شد'
      });
    } catch (error) {
      console.error('Logout error:', error);
      res.status(500).json({
        error: 'خطا در خروج'
      });
    }
  });

  // Validate token endpoint
  app.post("/api/auth/validate", async (req, res) => {
    try {
      const { token } = req.body;
      
      if (!token) {
        return res.status(400).json({
          error: 'Token is required'
        });
      }

      const verification = await authService.verifyAccessToken(token);
      
      res.json({
        valid: verification.valid,
        user: verification.user,
        error: verification.error
      });
    } catch (error) {
      console.error('Token validation error:', error);
      res.status(500).json({
        error: 'خطا در بررسی توکن'
      });
    }
  });

  // ===== DATA SOURCE MANAGEMENT ROUTES =====

  // Initialize default sources and start data extraction
  app.post("/api/sources/init", async (req, res) => {
    try {
      console.log("Initializing data sources...");
      await dataSourceManager.initializeDefaultSources();
      
      // Start extraction for all sources
      const jobId = await dataSourceManager.startExtractionJob();
      
      res.json({
        success: true,
        message: "منابع داده مقداردهی اولیه شد و استخراج آغاز گردید",
        jobId
      });
    } catch (error) {
      console.error('Initialize sources error:', error);
      res.status(500).json({ error: 'خطا در مقداردهی اولیه منابع' });
    }
  });

  // Get data source statistics
  app.get("/api/sources/stats", async (req, res) => {
    try {
      const stats = await dataSourceManager.getDataStatistics();
      res.json(stats);
    } catch (error) {
      console.error('Get source stats error:', error);
      res.status(500).json({ error: 'خطا در دریافت آمار منابع' });
    }
  });

  // Search documents
  app.get("/api/documents/search", async (req, res) => {
    try {
      const { q: query = '', type, tags } = req.query;
      const filters: any = {};
      
      if (type) filters.type = type as string;
      if (tags) filters.tags = (tags as string).split(',');
      
      const documents = await dataSourceManager.searchDocuments(query as string, filters);
      res.json(documents);
    } catch (error) {
      console.error('Document search error:', error);
      res.status(500).json({ error: 'خطا در جستجوی اسناد' });
    }
  });

  // Get extraction job status
  app.get("/api/sources/jobs/:jobId", async (req, res) => {
    try {
      const status = await dataSourceManager.getJobStatus(req.params.jobId);
      res.json(status);
    } catch (error) {
      console.error('Get job status error:', error);
      res.status(500).json({ error: 'خطا در دریافت وضعیت کار' });
    }
  });

  // ===== QUERY ROUTES =====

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
