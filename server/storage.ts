import { 
  User, 
  InsertUser, 
  Query, 
  InsertQuery, 
  QueryResult, 
  Source, 
  InsertSource,
  ProcessingPhase 
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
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

  async getUser(id: string): Promise<User | undefined> {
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

export const storage = new MemStorage();
