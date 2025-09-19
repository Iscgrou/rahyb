import { 
  User, 
  InsertUser, 
  Query, 
  InsertQuery, 
  QueryResult, 
  Source, 
  InsertSource,
  ProcessingPhase,
  users,
  queries,
  queryResults,
  sources
} from "@shared/schema";
import { randomUUID } from "crypto";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserById(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Query methods
  createQuery(query: InsertQuery): Promise<Query>;
  getQuery(id: string): Promise<Query | undefined>;
  getAllQueries(): Promise<Query[]>;
  updateQueryStatus(id: string, status: string): Promise<void>;

  // Query result methods
  createQueryResult(queryId: string, result: {
    executiveSummary: string;
    engineeredSolution: any;
    evidenceDossier: any;
    redTeamAnalysis: any;
    visualData: any;
    processingPhases: ProcessingPhase[];
  }): Promise<QueryResult>;
  getQueryResult(queryId: string): Promise<QueryResult | undefined>;

  // Source methods
  createSource(source: InsertSource): Promise<Source>;
  getQuerySources(queryId: string): Promise<Source[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private queries: Map<string, Query> = new Map();
  private queryResults: Map<string, QueryResult> = new Map();
  private sources: Map<string, Source> = new Map();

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
}

// Export storage instance based on environment
export const storage = process.env.DATABASE_URL ? new PostgresStorage() : new MemStorage();
