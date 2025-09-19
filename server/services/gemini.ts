import { GoogleGenAI } from "@google/genai";

// This API key is from Gemini Developer API Key, not vertex AI API Key
const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY || "" 
});

export async function generateWithPro(prompt: string, systemInstruction?: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-pro",
    config: {
      systemInstruction: systemInstruction || "You are RAH-YAB, an expert strategic AI assistant with adversarial mindset for anti-censorship analysis.",
    },
    contents: prompt,
  });

  return response.text || "Something went wrong";
}

export async function generateWithFlash(prompt: string, systemInstruction?: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash", 
    config: {
      systemInstruction: systemInstruction || "You are RAH-YAB, rapid analysis specialist for anti-censorship technologies.",
    },
    contents: prompt,
  });

  return response.text || "Something went wrong";
}

export async function generateStructuredResponse<T>(
  prompt: string, 
  schema: any,
  systemInstruction?: string,
  useFlash: boolean = false
): Promise<T> {
  try {
    const model = useFlash ? "gemini-2.5-flash" : "gemini-2.5-pro";
    
    const response = await ai.models.generateContent({
      model,
      config: {
        systemInstruction: systemInstruction || "You are RAH-YAB, expert in structured analysis of anti-censorship technologies.",
        responseMimeType: "application/json",
        responseSchema: schema,
      },
      contents: prompt,
    });

    const rawJson = response.text;
    
    if (rawJson) {
      const data: T = JSON.parse(rawJson);
      return data;
    } else {
      throw new Error("Empty response from model");
    }
  } catch (error) {
    throw new Error(`Failed to generate structured response: ${error}`);
  }
}

export async function analyzeVulnerabilities(content: string): Promise<any> {
  const prompt = `
  Analyze the following anti-censorship query with ADVERSARIAL MINDSET:

  Query: "${content}"

  Apply red team analysis:
  1. Identify all potential failure points
  2. Analyze vulnerability to DPI detection  
  3. Single points of failure
  4. How Iranian firewall might counter this
  5. Technical, operational, strategic risks
  
  Focus on V2Ray, Xray, REALITY protocol, Marzban panel vulnerabilities.
  
  Return detailed vulnerability assessment.
  `;

  const schema = {
    type: "object",
    properties: {
      vulnerabilities: {
        type: "array",
        items: { type: "string" }
      },
      detectionRisks: {
        type: "array", 
        items: { type: "string" }
      },
      mitigationStrategies: {
        type: "array",
        items: { type: "string" }
      },
      riskLevel: { type: "string" },
      antiFagileRecommendations: {
        type: "array",
        items: { type: "string" }
      }
    },
    required: ["vulnerabilities", "detectionRisks", "mitigationStrategies", "riskLevel", "antiFagileRecommendations"]
  };

  return await generateStructuredResponse(
    prompt,
    schema,
    "RAH-YAB adversarial analysis specialist focusing on anti-censorship vulnerability assessment"
  );
}

export async function synthesizeKnowledge(content: string, sources: any[]): Promise<any> {
  const prompt = `
  Synthesize knowledge for anti-censorship query: "${content}"
  
  Available sources: ${JSON.stringify(sources)}
  
  Apply deep technical analysis:
  1. Current state of V2Ray/Xray protocols
  2. REALITY protocol effectiveness against DPI
  3. Marzban panel optimization strategies
  4. Iran-specific firewall countermeasures
  5. Anti-fragile solution design
  
  Provide comprehensive technical synthesis.
  `;

  const schema = {
    type: "object", 
    properties: {
      technicalSummary: { type: "string" },
      protocolRecommendations: {
        type: "array",
        items: { type: "string" }
      },
      configurationGuidance: {
        type: "array", 
        items: { type: "string" }
      },
      emergingThreats: {
        type: "array",
        items: { type: "string" }
      },
      bestPractices: {
        type: "array",
        items: { type: "string" }
      }
    },
    required: ["technicalSummary", "protocolRecommendations", "configurationGuidance", "emergingThreats", "bestPractices"]
  };

  return await generateStructuredResponse(
    prompt,
    schema, 
    "RAH-YAB knowledge synthesis expert for anti-censorship technologies"
  );
}

export async function generateConceptualMap(content: string, analysis: any): Promise<any> {
  const prompt = `
  Generate conceptual map for: "${content}"
  
  Based on analysis: ${JSON.stringify(analysis)}
  
  Create nodes and edges representing:
  - Protocols (V2Ray, Xray, REALITY)
  - Tools (v2rayNG, V2BOX, Marzban)
  - Vulnerabilities identified
  - Mitigation concepts
  - Solution components
  
  Map relationships between concepts.
  `;

  const schema = {
    type: "object",
    properties: {
      nodes: {
        type: "array",
        items: {
          type: "object", 
          properties: {
            id: { type: "string" },
            label: { type: "string" },
            type: { 
              type: "string",
              enum: ["protocol", "tool", "vulnerability", "concept", "solution"]
            },
            details: { type: "string" },
            centrality: { 
              type: "number",
              minimum: 0,
              maximum: 1
            }
          },
          required: ["id", "label", "type", "details", "centrality"]
        }
      },
      edges: {
        type: "array",
        items: {
          type: "object",
          properties: {
            from: { type: "string" },
            to: { type: "string" }, 
            label: { type: "string" }
          },
          required: ["from", "to", "label"]
        }
      }
    },
    required: ["nodes", "edges"]
  };

  return await generateStructuredResponse(
    prompt,
    schema,
    "RAH-YAB conceptual mapping specialist for anti-censorship technology relationships"
  );
}
