import { storage } from "../storage";
import { DataSource, InsertDataSource } from "@shared/schema";
import { GitHubConnector } from "./connectors/github-connector";
import { DocsConnector } from "./connectors/docs-connector";
import { SocialConnector } from "./connectors/social-connector";

// Default data sources from user requirements
const DEFAULT_SOURCES: InsertDataSource[] = [
  // GitHub repositories
  {
    sourceId: "v2ray-core",
    type: "github",
    subtype: "repository",
    name: "V2Ray Core",
    url: "https://github.com/v2ray/v2ray-core",
    repoOwner: "v2ray",
    repoName: "v2ray-core",
    strategy: "github_full",
    frequency: 3600,
    enabled: true,
    metadata: { extractReleases: 3, extractIssues: true, extractDiscussions: true }
  },
  {
    sourceId: "v2fly-core",
    type: "github",
    subtype: "repository", 
    name: "V2Fly Core",
    url: "https://github.com/v2fly/v2ray-core",
    repoOwner: "v2fly",
    repoName: "v2ray-core",
    strategy: "github_full",
    frequency: 3600,
    enabled: true,
    metadata: { extractReleases: 3, extractIssues: true, extractDiscussions: true }
  },
  {
    sourceId: "xray-core",
    type: "github",
    subtype: "repository",
    name: "Xray Core",
    url: "https://github.com/XTLS/Xray-core",
    repoOwner: "XTLS",
    repoName: "Xray-core",
    strategy: "github_full",
    frequency: 3600,
    enabled: true,
    metadata: { extractReleases: 3, extractIssues: true, extractDiscussions: true }
  },
  {
    sourceId: "xtls-reality",
    type: "github",
    subtype: "repository",
    name: "XTLS Reality",
    url: "https://github.com/XTLS/REALITY",
    repoOwner: "XTLS",
    repoName: "REALITY",
    strategy: "github_full",
    frequency: 3600,
    enabled: true,
    metadata: { extractReleases: 3, extractIssues: true, extractDiscussions: true }
  },
  {
    sourceId: "xray-examples",
    type: "github",
    subtype: "repository",
    name: "Xray Examples",
    url: "https://github.com/XTLS/Xray-examples",
    repoOwner: "XTLS",
    repoName: "Xray-examples",
    strategy: "github_basic",
    frequency: 7200,
    enabled: true,
    metadata: { extractReleases: 1, extractIssues: false, extractDiscussions: false }
  },
  {
    sourceId: "xray-docs",
    type: "github",
    subtype: "repository",
    name: "Xray Documentation",
    url: "https://github.com/XTLS/Xray-docs-next",
    repoOwner: "XTLS",
    repoName: "Xray-docs-next",
    strategy: "github_basic",
    frequency: 7200,
    enabled: true,
    metadata: { extractReleases: 1, extractIssues: false, extractDiscussions: false }
  },
  {
    sourceId: "xray-install",
    type: "github",
    subtype: "repository",
    name: "Xray Install",
    url: "https://github.com/XTLS/Xray-install",
    repoOwner: "XTLS",
    repoName: "Xray-install",
    strategy: "github_basic",
    frequency: 7200,
    enabled: true,
    metadata: { extractReleases: 1, extractIssues: false, extractDiscussions: false }
  },
  {
    sourceId: "libxray",
    type: "github",
    subtype: "repository",
    name: "libXray",
    url: "https://github.com/XTLS/libXray",
    repoOwner: "XTLS",
    repoName: "libXray",
    strategy: "github_basic",
    frequency: 7200,
    enabled: true,
    metadata: { extractReleases: 1, extractIssues: false, extractDiscussions: false }
  },
  {
    sourceId: "xtls-utls",
    type: "github",
    subtype: "repository",
    name: "XTLS uTLS",
    url: "https://github.com/XTLS/utls",
    repoOwner: "XTLS",
    repoName: "utls",
    strategy: "github_basic",
    frequency: 7200,
    enabled: true,
    metadata: { extractReleases: 1, extractIssues: false, extractDiscussions: false }
  },
  {
    sourceId: "reality-scanner",
    type: "github",
    subtype: "repository",
    name: "RealiTLScanner",
    url: "https://github.com/XTLS/RealiTLScanner",
    repoOwner: "XTLS",
    repoName: "RealiTLScanner",
    strategy: "github_basic",
    frequency: 7200,
    enabled: true,
    metadata: { extractReleases: 1, extractIssues: false, extractDiscussions: false }
  },
  {
    sourceId: "xtls-badvpn",
    type: "github",
    subtype: "repository",
    name: "XTLS BadVPN",
    url: "https://github.com/XTLS/badvpn",
    repoOwner: "XTLS",
    repoName: "badvpn",
    strategy: "github_basic",
    frequency: 7200,
    enabled: true,
    metadata: { extractReleases: 1, extractIssues: false, extractDiscussions: false }
  },
  {
    sourceId: "marzban-main",
    type: "github",
    subtype: "repository",
    name: "Marzban",
    url: "https://github.com/Gozargah/Marzban",
    repoOwner: "Gozargah",
    repoName: "Marzban",
    strategy: "github_full",
    frequency: 3600,
    enabled: true,
    metadata: { extractReleases: 3, extractIssues: true, extractDiscussions: true }
  },
  {
    sourceId: "marzban-node",
    type: "github",
    subtype: "repository",
    name: "Marzban Node",
    url: "https://github.com/Gozargah/Marzban-node",
    repoOwner: "Gozargah",
    repoName: "Marzban-node",
    strategy: "github_full",
    frequency: 3600,
    enabled: true,
    metadata: { extractReleases: 3, extractIssues: true, extractDiscussions: true }
  },

  // Documentation sites
  {
    sourceId: "v2ray-docs",
    type: "docs",
    subtype: "website",
    name: "V2Ray Official Documentation",
    url: "https://v2ray.com/",
    strategy: "docs_crawl",
    frequency: 7200,
    enabled: true,
    metadata: { maxDepth: 3, followSitemap: true, extractCode: true }
  },
  {
    sourceId: "xtls-vless-inbound",
    type: "docs",
    subtype: "page",
    name: "XTLS VLESS Inbound Configuration",
    url: "https://xtls.github.io/en/config/inbounds/vless.html",
    strategy: "docs_single",
    frequency: 14400,
    enabled: true,
    metadata: { extractCode: true, followLinks: true }
  },
  {
    sourceId: "xtls-vless-outbound",
    type: "docs",
    subtype: "page",
    name: "XTLS VLESS Outbound Configuration",
    url: "https://xtls.github.io/en/config/outbounds/vless.html",
    strategy: "docs_single",
    frequency: 14400,
    enabled: true,
    metadata: { extractCode: true, followLinks: true }
  },

  // Social media sources
  {
    sourceId: "ircfspace-twitter",
    type: "social",
    subtype: "twitter",
    name: "IRCF Space Twitter",
    url: "https://x.com/ircfspace/",
    strategy: "social_twitter",
    frequency: 3600,
    enabled: true,
    metadata: { maxTweets: 50, includeReplies: false }
  },
  {
    sourceId: "ircfspace-medium",
    type: "social",
    subtype: "medium",
    name: "IRCF Space Medium",
    url: "https://medium.com/@ircfspace",
    strategy: "social_medium",
    frequency: 7200,
    enabled: true,
    metadata: { maxArticles: 20, includeComments: false }
  },
  {
    sourceId: "tunnel-guide-telegraph",
    type: "social",
    subtype: "telegraph",
    name: "Tunnel Server Guide",
    url: "https://telegra.ph/نحوه-تانل-زدن-به-سرور-خارج-05-17",
    strategy: "social_telegraph",
    frequency: 86400,
    enabled: true,
    metadata: { extractImages: true }
  }
];

export class DataSourceManager {
  private githubConnector: GitHubConnector;
  private docsConnector: DocsConnector;
  private socialConnector: SocialConnector;
  private processingJobs: Map<string, boolean> = new Map();

  constructor() {
    this.githubConnector = new GitHubConnector();
    this.docsConnector = new DocsConnector();
    this.socialConnector = new SocialConnector();
  }

  /**
   * Initialize default data sources
   */
  async initializeDefaultSources(): Promise<void> {
    console.log("Initializing default data sources...");
    
    try {
      const existingSources = await storage.getAllDataSources();
      const existingSourceIds = new Set(existingSources.map(s => s.sourceId));

      for (const sourceConfig of DEFAULT_SOURCES) {
        if (!existingSourceIds.has(sourceConfig.sourceId)) {
          await storage.createDataSource(sourceConfig);
          console.log(`Added source: ${sourceConfig.name}`);
        }
      }
      
      console.log(`Initialized ${DEFAULT_SOURCES.length} default sources`);
    } catch (error) {
      console.error("Failed to initialize default sources:", error);
      throw error;
    }
  }

  /**
   * Start data extraction from all enabled sources
   */
  async startExtractionJob(sourceId?: string): Promise<string> {
    try {
      const sources = sourceId 
        ? [await storage.getDataSource(sourceId)].filter(Boolean) as DataSource[]
        : (await storage.getAllDataSources()).filter(s => s.enabled);

      if (sources.length === 0) {
        throw new Error(sourceId ? `Source not found: ${sourceId}` : "No enabled sources found");
      }

      const jobId = `extract_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Create extraction job record
      await storage.createExtractionJob({
        sourceId: sourceId || "all",
        jobId,
        status: "pending",
        metadata: { sourcesCount: sources.length }
      });

      // Start processing asynchronously
      this.processExtractionJob(jobId, sources);

      return jobId;
    } catch (error) {
      console.error("Failed to start extraction job:", error);
      throw error;
    }
  }

  /**
   * Process extraction job for multiple sources
   */
  private async processExtractionJob(jobId: string, sources: DataSource[]): Promise<void> {
    try {
      await storage.updateExtractionJobStatus(jobId, "running");
      let totalDocuments = 0;

      for (const source of sources) {
        if (this.processingJobs.has(source.sourceId)) {
          console.log(`Skipping ${source.name} - already processing`);
          continue;
        }

        this.processingJobs.set(source.sourceId, true);
        
        try {
          const documents = await this.extractFromSource(source);
          totalDocuments += documents;
          
          // Update last processed time
          await storage.updateDataSource(source.sourceId, {
            lastProcessed: new Date()
          });
          
          console.log(`Extracted ${documents} documents from ${source.name}`);
        } catch (sourceError) {
          console.error(`Failed to extract from ${source.name}:`, sourceError);
        } finally {
          this.processingJobs.delete(source.sourceId);
        }
      }

      await storage.updateExtractionJobStatus(jobId, "completed", {
        documentsProcessed: totalDocuments,
        completedAt: new Date().toISOString()
      });

      console.log(`Extraction job ${jobId} completed. Total documents: ${totalDocuments}`);
    } catch (error) {
      console.error(`Extraction job ${jobId} failed:`, error);
      await storage.updateExtractionJobStatus(jobId, "failed", {
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  }

  /**
   * Extract data from a specific source
   */
  private async extractFromSource(source: DataSource): Promise<number> {
    try {
      switch (source.type) {
        case "github":
          return await this.githubConnector.extractFromRepository(source);
        case "docs":
          return await this.docsConnector.extractFromWebsite(source);
        case "social":
          return await this.socialConnector.extractFromSocialMedia(source);
        default:
          console.warn(`Unknown source type: ${source.type}`);
          return 0;
      }
    } catch (error) {
      console.error(`Failed to extract from ${source.name}:`, error);
      return 0;
    }
  }

  /**
   * Get extraction job status
   */
  async getJobStatus(jobId: string): Promise<any> {
    const job = await storage.getExtractionJob(jobId);
    if (!job) {
      throw new Error(`Job not found: ${jobId}`);
    }

    return {
      jobId: job.jobId,
      status: job.status,
      startedAt: job.startedAt,
      completedAt: job.completedAt,
      documentsProcessed: job.documentsProcessed,
      errorMessage: job.errorMessage,
      metadata: job.metadata
    };
  }

  /**
   * Search documents across all sources
   */
  async searchDocuments(query: string, filters?: { type?: string; tags?: string[] }): Promise<any[]> {
    try {
      const documents = await storage.searchDocuments(query, filters);
      
      return documents.map(doc => ({
        id: doc.id,
        sourceId: doc.sourceId,
        title: doc.title,
        content: doc.content ? doc.content.substring(0, 500) + '...' : null,
        url: doc.url,
        type: doc.type,
        author: doc.author,
        tags: doc.tags,
        publishedAt: doc.publishedAt,
        updatedAt: doc.updatedAt
      }));
    } catch (error) {
      console.error("Search failed:", error);
      throw error;
    }
  }

  /**
   * Get statistics about extracted data
   */
  async getDataStatistics(): Promise<any> {
    try {
      const sources = await storage.getAllDataSources();
      const activeJobs = await storage.getActiveExtractionJobs();
      
      const stats = {
        totalSources: sources.length,
        enabledSources: sources.filter(s => s.enabled).length,
        sourcesByType: sources.reduce((acc, source) => {
          acc[source.type] = (acc[source.type] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        activeJobs: activeJobs.length,
        lastUpdateTimes: sources
          .filter(s => s.lastProcessed)
          .map(s => ({
            name: s.name,
            lastProcessed: s.lastProcessed
          }))
          .sort((a, b) => new Date(b.lastProcessed!).getTime() - new Date(a.lastProcessed!).getTime())
          .slice(0, 10)
      };

      return stats;
    } catch (error) {
      console.error("Failed to get statistics:", error);
      throw error;
    }
  }
}

export const dataSourceManager = new DataSourceManager();