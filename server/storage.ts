import { 
  User, 
  InsertUser, 
  Query, 
  InsertQuery, 
  QueryResult, 
  Source, 
  InsertSource,
  ProcessingPhase,
  DataSource,
  InsertDataSource,
  Document,
  InsertDocument,
  ContentVersion,
  InsertContentVersion,
  ExtractionJob,
  InsertExtractionJob,
  users,
  queries,
  queryResults,
  sources,
  dataSources,
  documents,
  contentVersions,
  extractionJobs
} from "@shared/schema";
import { randomUUID } from "crypto";
import { db } from "./db";
import { eq, desc, sql } from "drizzle-orm";

export interface IStorage {
  // Data Source Management methods
  createDataSource(dataSource: InsertDataSource): Promise<DataSource>;
  getAllDataSources(): Promise<DataSource[]>;
  getDataSource(sourceId: string): Promise<DataSource | undefined>;
  updateDataSource(sourceId: string, updates: Partial<InsertDataSource>): Promise<void>;
  deleteDataSource(sourceId: string): Promise<void>;
  
  // Document methods
  createDocument(document: InsertDocument): Promise<Document>;
  getDocument(id: string): Promise<Document | undefined>;
  getDocumentsBySource(sourceId: string): Promise<Document[]>;
  searchDocuments(query: string, filters?: { type?: string; tags?: string[] }): Promise<Document[]>;
  updateDocument(id: string, updates: Partial<InsertDocument>): Promise<void>;
  
  // Content Version methods
  createContentVersion(version: InsertContentVersion): Promise<ContentVersion>;
  getDocumentVersions(documentId: string): Promise<ContentVersion[]>;
  
  // Extraction Job methods
  createExtractionJob(job: InsertExtractionJob): Promise<ExtractionJob>;
  getExtractionJob(jobId: string): Promise<ExtractionJob | undefined>;
  updateExtractionJobStatus(jobId: string, status: string, metadata?: any): Promise<void>;
  getActiveExtractionJobs(): Promise<ExtractionJob[]>;

  // Legacy methods (deprecated)
  createQuery(query: InsertQuery): Promise<Query>;
  getQuery(id: string): Promise<Query | undefined>;
  getAllQueries(): Promise<Query[]>;
  updateQueryStatus(id: string, status: string): Promise<void>;
  createQueryResult(queryId: string, result: {
    executiveSummary: string;
    engineeredSolution: any;
    evidenceDossier: any;
    redTeamAnalysis: any;
    visualData: any;
    processingPhases: ProcessingPhase[];
  }): Promise<QueryResult>;
  getQueryResult(queryId: string): Promise<QueryResult | undefined>;
  createSource(source: InsertSource): Promise<Source>;
  getQuerySources(queryId: string): Promise<Source[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private queries: Map<string, Query> = new Map();
  private queryResults: Map<string, QueryResult> = new Map();
  private sources: Map<string, Source> = new Map();
  private dataSources: Map<string, DataSource> = new Map();
  private documents: Map<string, Document> = new Map();
  private contentVersions: Map<string, ContentVersion> = new Map();
  private extractionJobs: Map<string, ExtractionJob> = new Map();

  constructor() {
    // Create default user mgr/8679 synchronously
    this.initDefaultUser();
  }

  private initDefaultUser() {
    // Simple hash for default user - not async
    const defaultUser: User = {
      id: 'default-mgr-user',
      username: 'mgr',
      password: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LeaGGaKJL/HCZE7EK' // Pre-hashed '8679'
    };
    
    this.users.set(defaultUser.id, defaultUser);
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserById(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createQuery(insertQuery: InsertQuery): Promise<Query> {
    const id = randomUUID();
    const query: Query = {
      id,
      userId: null, // Set to null for now, implement user system later
      content: insertQuery.content,
      status: "pending",
      searchLevel: insertQuery.searchLevel ?? "deep",
      adversarialMode: insertQuery.adversarialMode ?? true,
      deepSearch: insertQuery.deepSearch ?? true,
      createdAt: new Date(),
      completedAt: null,
    };
    this.queries.set(id, query);
    return query;
  }

  async getQuery(id: string): Promise<Query | undefined> {
    return this.queries.get(id);
  }

  async getAllQueries(): Promise<Query[]> {
    return Array.from(this.queries.values()).sort((a, b) => 
      (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0)
    );
  }

  async updateQueryStatus(id: string, status: string): Promise<void> {
    const query = this.queries.get(id);
    if (query) {
      query.status = status;
      if (status === "completed") {
        query.completedAt = new Date();
      }
      this.queries.set(id, query);
    }
  }

  async createQueryResult(queryId: string, result: {
    executiveSummary: string;
    engineeredSolution: any;
    evidenceDossier: any;
    redTeamAnalysis: any;
    visualData: any;
    processingPhases: ProcessingPhase[];
  }): Promise<QueryResult> {
    const id = randomUUID();
    const queryResult: QueryResult = {
      id,
      queryId,
      executiveSummary: result.executiveSummary,
      engineeredSolution: result.engineeredSolution,
      evidenceDossier: result.evidenceDossier,
      redTeamAnalysis: result.redTeamAnalysis,
      visualData: result.visualData,
      processingPhases: result.processingPhases,
      createdAt: new Date(),
    };
    this.queryResults.set(id, queryResult);
    return queryResult;
  }

  async getQueryResult(queryId: string): Promise<QueryResult | undefined> {
    return Array.from(this.queryResults.values()).find(
      result => result.queryId === queryId
    );
  }

  async createSource(insertSource: InsertSource): Promise<Source> {
    const id = randomUUID();
    const source: Source = {
      id,
      queryId: insertSource.queryId,
      url: insertSource.url,
      title: insertSource.title ?? null,
      summary: insertSource.summary ?? null,
      relevanceScore: insertSource.relevanceScore ?? null,
      isVerified: insertSource.isVerified ?? null,
      discoveredAt: new Date(),
    };
    this.sources.set(id, source);
    return source;
  }

  async getQuerySources(queryId: string): Promise<Source[]> {
    return Array.from(this.sources.values())
      .filter(source => source.queryId === queryId)
      .sort((a, b) => (b.relevanceScore || 0) - (a.relevanceScore || 0));
  }

  // Data Source Management methods
  async createDataSource(dataSource: InsertDataSource): Promise<DataSource> {
    const id = randomUUID();
    const newDataSource: DataSource = {
      id,
      sourceId: dataSource.sourceId,
      type: dataSource.type,
      subtype: dataSource.subtype || null,
      name: dataSource.name,
      url: dataSource.url,
      repoOwner: dataSource.repoOwner || null,
      repoName: dataSource.repoName || null,
      strategy: dataSource.strategy,
      frequency: dataSource.frequency || 3600,
      enabled: dataSource.enabled ?? true,
      lastProcessed: dataSource.lastProcessed || null,
      metadata: dataSource.metadata || null,
      createdAt: new Date()
    };
    this.dataSources.set(id, newDataSource);
    return newDataSource;
  }

  async getAllDataSources(): Promise<DataSource[]> {
    return Array.from(this.dataSources.values());
  }

  async getDataSource(sourceId: string): Promise<DataSource | undefined> {
    return Array.from(this.dataSources.values()).find(ds => ds.sourceId === sourceId);
  }

  async updateDataSource(sourceId: string, updates: Partial<InsertDataSource>): Promise<void> {
    const dataSource = Array.from(this.dataSources.values()).find(ds => ds.sourceId === sourceId);
    if (dataSource) {
      Object.assign(dataSource, updates);
      this.dataSources.set(dataSource.id, dataSource);
    }
  }

  async deleteDataSource(sourceId: string): Promise<void> {
    const entry = Array.from(this.dataSources.entries()).find(([_, ds]) => ds.sourceId === sourceId);
    if (entry) {
      this.dataSources.delete(entry[0]);
    }
  }

  // Document methods
  async createDocument(document: InsertDocument): Promise<Document> {
    const id = randomUUID();
    const newDocument: Document = {
      id,
      sourceId: document.sourceId,
      documentId: document.documentId,
      type: document.type,
      title: document.title,
      content: document.content || null,
      url: document.url || null,
      author: document.author || null,
      tags: document.tags || [],
      contentHash: document.contentHash,
      version: document.version || 1,
      publishedAt: document.publishedAt || null,
      updatedAt: new Date(),
      metadata: document.metadata || null
    };
    this.documents.set(id, newDocument);
    return newDocument;
  }

  async getDocument(id: string): Promise<Document | undefined> {
    return this.documents.get(id);
  }

  async getDocumentsBySource(sourceId: string): Promise<Document[]> {
    return Array.from(this.documents.values()).filter(doc => doc.sourceId === sourceId);
  }

  async searchDocuments(query: string, filters?: { type?: string; tags?: string[] }): Promise<Document[]> {
    const docs = Array.from(this.documents.values());
    return docs.filter(doc => {
      // Basic text search
      const matchesQuery = !query || 
        doc.title.toLowerCase().includes(query.toLowerCase()) ||
        (doc.content && doc.content.toLowerCase().includes(query.toLowerCase()));
      
      // Filter by type
      const matchesType = !filters?.type || doc.type === filters.type;
      
      // Filter by tags
      const matchesTags = !filters?.tags || 
        filters.tags.some(tag => doc.tags?.includes(tag));
      
      return matchesQuery && matchesType && matchesTags;
    });
  }

  async updateDocument(id: string, updates: Partial<InsertDocument>): Promise<void> {
    const document = this.documents.get(id);
    if (document) {
      Object.assign(document, updates, { updatedAt: new Date() });
      this.documents.set(id, document);
    }
  }

  // Content Version methods
  async createContentVersion(version: InsertContentVersion): Promise<ContentVersion> {
    const id = randomUUID();
    const newVersion: ContentVersion = {
      id,
      documentId: version.documentId,
      version: version.version,
      contentHash: version.contentHash,
      content: version.content || null,
      changeSummary: version.changeSummary || null,
      createdAt: new Date()
    };
    this.contentVersions.set(id, newVersion);
    return newVersion;
  }

  async getDocumentVersions(documentId: string): Promise<ContentVersion[]> {
    return Array.from(this.contentVersions.values())
      .filter(version => version.documentId === documentId)
      .sort((a, b) => b.version - a.version);
  }

  // Extraction Job methods
  async createExtractionJob(job: InsertExtractionJob): Promise<ExtractionJob> {
    const id = randomUUID();
    const newJob: ExtractionJob = {
      id,
      sourceId: job.sourceId,
      jobId: job.jobId,
      status: job.status,
      startedAt: new Date(),
      completedAt: job.completedAt || null,
      documentsProcessed: job.documentsProcessed || 0,
      errorMessage: job.errorMessage || null,
      metadata: job.metadata || null
    };
    this.extractionJobs.set(id, newJob);
    return newJob;
  }

  async getExtractionJob(jobId: string): Promise<ExtractionJob | undefined> {
    return Array.from(this.extractionJobs.values()).find(job => job.jobId === jobId);
  }

  async updateExtractionJobStatus(jobId: string, status: string, metadata?: any): Promise<void> {
    const job = Array.from(this.extractionJobs.values()).find(j => j.jobId === jobId);
    if (job) {
      job.status = status;
      if (status === "completed" || status === "failed") {
        job.completedAt = new Date();
      }
      if (metadata) {
        job.metadata = { ...job.metadata, ...metadata };
        if (metadata.documentsProcessed) {
          job.documentsProcessed = metadata.documentsProcessed;
        }
        if (metadata.error) {
          job.errorMessage = metadata.error;
        }
      }
      this.extractionJobs.set(job.id, job);
    }
  }

  async getActiveExtractionJobs(): Promise<ExtractionJob[]> {
    return Array.from(this.extractionJobs.values())
      .filter(job => job.status === "pending" || job.status === "running");
  }
}

export class PostgresStorage implements IStorage {
  constructor() {
    // Initialize default user for PostgreSQL
    this.initDefaultUser();
  }

  private async initDefaultUser() {
    try {
      if (!db) return;
      
      // Check if default user exists
      const [existingUser] = await db.select().from(users).where(eq(users.username, 'mgr'));
      
      if (!existingUser) {
        // Create default user mgr/8679
        await db.insert(users).values({
          id: 'default-mgr-user',
          username: 'mgr',
          password: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LeaGGaKJL/HCZE7EK' // Pre-hashed '8679'
        });
      }
    } catch (error) {
      console.log('Default user initialization skipped (database not ready)');
    }
  }

  async getUser(id: string): Promise<User | undefined> {
    if (!db) throw new Error("Database not available");
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserById(id: string): Promise<User | undefined> {
    if (!db) throw new Error("Database not available");
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    if (!db) throw new Error("Database not available");
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    if (!db) throw new Error("Database not available");
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async createQuery(insertQuery: InsertQuery): Promise<Query> {
    if (!db) throw new Error("Database not available");
    const [query] = await db
      .insert(queries)
      .values({
        content: insertQuery.content,
        searchLevel: insertQuery.searchLevel,
        adversarialMode: insertQuery.adversarialMode,
        deepSearch: insertQuery.deepSearch,
        userId: null, // Set to null for now
      })
      .returning();
    return query;
  }

  async getQuery(id: string): Promise<Query | undefined> {
    if (!db) throw new Error("Database not available");
    const [query] = await db.select().from(queries).where(eq(queries.id, id));
    return query || undefined;
  }

  async getAllQueries(): Promise<Query[]> {
    if (!db) throw new Error("Database not available");
    return await db
      .select()
      .from(queries)
      .orderBy(desc(queries.createdAt));
  }

  async updateQueryStatus(id: string, status: string): Promise<void> {
    if (!db) throw new Error("Database not available");
    const updateData: { status: string; completedAt?: Date } = { status };
    if (status === "completed") {
      updateData.completedAt = new Date();
    }
    await db
      .update(queries)
      .set(updateData)
      .where(eq(queries.id, id));
  }

  async createQueryResult(queryId: string, result: {
    executiveSummary: string;
    engineeredSolution: any;
    evidenceDossier: any;
    redTeamAnalysis: any;
    visualData: any;
    processingPhases: ProcessingPhase[];
  }): Promise<QueryResult> {
    if (!db) throw new Error("Database not available");
    const [queryResult] = await db
      .insert(queryResults)
      .values({
        queryId,
        executiveSummary: result.executiveSummary,
        engineeredSolution: result.engineeredSolution,
        evidenceDossier: result.evidenceDossier,
        redTeamAnalysis: result.redTeamAnalysis,
        visualData: result.visualData,
        processingPhases: result.processingPhases,
      })
      .returning();
    return queryResult;
  }

  async getQueryResult(queryId: string): Promise<QueryResult | undefined> {
    if (!db) throw new Error("Database not available");
    const [result] = await db
      .select()
      .from(queryResults)
      .where(eq(queryResults.queryId, queryId));
    return result || undefined;
  }

  async createSource(insertSource: InsertSource): Promise<Source> {
    if (!db) throw new Error("Database not available");
    const [source] = await db
      .insert(sources)
      .values({
        queryId: insertSource.queryId,
        url: insertSource.url,
        title: insertSource.title,
        summary: insertSource.summary,
        relevanceScore: insertSource.relevanceScore,
        isVerified: insertSource.isVerified,
      })
      .returning();
    return source;
  }

  async getQuerySources(queryId: string): Promise<Source[]> {
    if (!db) throw new Error("Database not available");
    return await db
      .select()
      .from(sources)
      .where(eq(sources.queryId, queryId))
      .orderBy(desc(sources.relevanceScore));
  }

  // Data Source Management methods
  async createDataSource(dataSource: InsertDataSource): Promise<DataSource> {
    if (!db) throw new Error("Database not available");
    const [newDataSource] = await db
      .insert(dataSources)
      .values(dataSource)
      .returning();
    return newDataSource;
  }

  async getAllDataSources(): Promise<DataSource[]> {
    if (!db) throw new Error("Database not available");
    return await db.select().from(dataSources);
  }

  async getDataSource(sourceId: string): Promise<DataSource | undefined> {
    if (!db) throw new Error("Database not available");
    const [dataSource] = await db
      .select()
      .from(dataSources)
      .where(eq(dataSources.sourceId, sourceId));
    return dataSource || undefined;
  }

  async updateDataSource(sourceId: string, updates: Partial<InsertDataSource>): Promise<void> {
    if (!db) throw new Error("Database not available");
    await db
      .update(dataSources)
      .set(updates)
      .where(eq(dataSources.sourceId, sourceId));
  }

  async deleteDataSource(sourceId: string): Promise<void> {
    if (!db) throw new Error("Database not available");
    await db
      .delete(dataSources)
      .where(eq(dataSources.sourceId, sourceId));
  }

  // Document methods
  async createDocument(document: InsertDocument): Promise<Document> {
    if (!db) throw new Error("Database not available");
    const [newDocument] = await db
      .insert(documents)
      .values(document)
      .returning();
    return newDocument;
  }

  async getDocument(id: string): Promise<Document | undefined> {
    if (!db) throw new Error("Database not available");
    const [document] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, id));
    return document || undefined;
  }

  async getDocumentsBySource(sourceId: string): Promise<Document[]> {
    if (!db) throw new Error("Database not available");
    return await db
      .select()
      .from(documents)
      .where(eq(documents.sourceId, sourceId));
  }

  async searchDocuments(query: string, filters?: { type?: string; tags?: string[] }): Promise<Document[]> {
    if (!db) throw new Error("Database not available");
    
    // Basic implementation - can be enhanced with full-text search
    let dbQuery = db.select().from(documents);
    
    // This is a simplified search - in production you'd want proper full-text search
    const results = await dbQuery;
    
    return results.filter(doc => {
      const matchesQuery = !query || 
        doc.title.toLowerCase().includes(query.toLowerCase()) ||
        (doc.content && doc.content.toLowerCase().includes(query.toLowerCase()));
      
      const matchesType = !filters?.type || doc.type === filters.type;
      const matchesTags = !filters?.tags || 
        filters.tags.some(tag => doc.tags?.includes(tag));
      
      return matchesQuery && matchesType && matchesTags;
    });
  }

  async updateDocument(id: string, updates: Partial<InsertDocument>): Promise<void> {
    if (!db) throw new Error("Database not available");
    const updateData = { ...updates, updatedAt: new Date() } as any;
    await db
      .update(documents)
      .set(updateData)
      .where(eq(documents.id, id));
  }

  // Content Version methods
  async createContentVersion(version: InsertContentVersion): Promise<ContentVersion> {
    if (!db) throw new Error("Database not available");
    const [newVersion] = await db
      .insert(contentVersions)
      .values(version)
      .returning();
    return newVersion;
  }

  async getDocumentVersions(documentId: string): Promise<ContentVersion[]> {
    if (!db) throw new Error("Database not available");
    return await db
      .select()
      .from(contentVersions)
      .where(eq(contentVersions.documentId, documentId))
      .orderBy(desc(contentVersions.version));
  }

  // Extraction Job methods
  async createExtractionJob(job: InsertExtractionJob): Promise<ExtractionJob> {
    if (!db) throw new Error("Database not available");
    const [newJob] = await db
      .insert(extractionJobs)
      .values(job)
      .returning();
    return newJob;
  }

  async getExtractionJob(jobId: string): Promise<ExtractionJob | undefined> {
    if (!db) throw new Error("Database not available");
    const [job] = await db
      .select()
      .from(extractionJobs)
      .where(eq(extractionJobs.jobId, jobId));
    return job || undefined;
  }

  async updateExtractionJobStatus(jobId: string, status: string, metadata?: any): Promise<void> {
    if (!db) throw new Error("Database not available");
    const updates: any = { status };
    
    if (status === "completed" || status === "failed") {
      updates.completedAt = new Date();
    }
    
    if (metadata) {
      updates.metadata = metadata;
      if (metadata.documentsProcessed) {
        updates.documentsProcessed = metadata.documentsProcessed;
      }
      if (metadata.error) {
        updates.errorMessage = metadata.error;
      }
    }
    
    await db
      .update(extractionJobs)
      .set(updates)
      .where(eq(extractionJobs.jobId, jobId));
  }

  async getActiveExtractionJobs(): Promise<ExtractionJob[]> {
    if (!db) throw new Error("Database not available");
    const pendingJobs = await db
      .select()
      .from(extractionJobs)
      .where(eq(extractionJobs.status, 'pending'));
    const runningJobs = await db
      .select()
      .from(extractionJobs)
      .where(eq(extractionJobs.status, 'running'));
    return [...pendingJobs, ...runningJobs];
  }
}

// Export storage instance based on environment
export const storage = process.env.DATABASE_URL ? new PostgresStorage() : new MemStorage();
