import { sql } from "drizzle-orm";
import { pgTable, text, varchar, jsonb, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const queries = pgTable("queries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  content: text("content").notNull(),
  status: text("status").notNull().default("pending"), // pending, processing, completed, failed
  searchLevel: text("search_level").notNull().default("deep"), // fast, medium, deep
  adversarialMode: boolean("adversarial_mode").notNull().default(true),
  deepSearch: boolean("deep_search").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const queryResults = pgTable("query_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  queryId: varchar("query_id").notNull().references(() => queries.id),
  executiveSummary: text("executive_summary"),
  engineeredSolution: jsonb("engineered_solution"),
  evidenceDossier: jsonb("evidence_dossier"),
  redTeamAnalysis: jsonb("red_team_analysis"),
  visualData: jsonb("visual_data"),
  processingPhases: jsonb("processing_phases"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const sources = pgTable("sources", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  queryId: varchar("query_id").notNull().references(() => queries.id),
  url: text("url").notNull(),
  title: text("title"),
  summary: text("summary"),
  relevanceScore: integer("relevance_score").default(0),
  isVerified: boolean("is_verified").default(false),
  discoveredAt: timestamp("discovered_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertQuerySchema = createInsertSchema(queries).pick({
  content: true,
  searchLevel: true,
  adversarialMode: true,
  deepSearch: true,
}).extend({
  content: z.string().min(10, "Query must be at least 10 characters long"),
  searchLevel: z.enum(["fast", "medium", "deep"]),
});

export const insertSourceSchema = createInsertSchema(sources).pick({
  queryId: true,
  url: true,
  title: true,
  summary: true,
  relevanceScore: true,
  isVerified: true,
});

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Query = typeof queries.$inferSelect;
export type InsertQuery = z.infer<typeof insertQuerySchema>;
export type QueryResult = typeof queryResults.$inferSelect;
export type Source = typeof sources.$inferSelect;
export type InsertSource = z.infer<typeof insertSourceSchema>;

// ===== Data Source Management Tables =====

// Data Source Registry
export const dataSources = pgTable("data_sources", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sourceId: varchar("source_id", { length: 255 }).notNull().unique(),
  type: varchar("type", { length: 50 }).notNull(), // 'github', 'docs', 'social'
  subtype: varchar("subtype", { length: 50 }), // 'repository', 'website', 'twitter', etc.
  name: text("name").notNull(),
  url: text("url").notNull(),
  repoOwner: varchar("repo_owner", { length: 100 }),
  repoName: varchar("repo_name", { length: 100 }),
  strategy: varchar("strategy", { length: 100 }).notNull(), // extraction strategy
  frequency: integer("frequency").default(3600), // seconds
  enabled: boolean("enabled").default(true),
  lastProcessed: timestamp("last_processed"),
  metadata: jsonb("metadata"), // source-specific config
  createdAt: timestamp("created_at").defaultNow(),
});

// Extracted Documents
export const documents = pgTable("documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sourceId: varchar("source_id", { length: 255 }).notNull(),
  documentId: varchar("document_id", { length: 255 }).notNull(), // unique per source
  type: varchar("type", { length: 50 }).notNull(), // 'release', 'issue', 'discussion', 'article', 'post'
  title: text("title").notNull(),
  content: text("content"),
  url: text("url"),
  author: varchar("author", { length: 255 }),
  tags: text("tags").array(), // extracted tags/topics
  contentHash: varchar("content_hash", { length: 64 }).notNull(),
  version: integer("version").default(1),
  publishedAt: timestamp("published_at"),
  updatedAt: timestamp("updated_at").defaultNow(),
  metadata: jsonb("metadata"), // type-specific data
});

// Content Versions for tracking changes
export const contentVersions = pgTable("content_versions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  documentId: varchar("document_id").notNull().references(() => documents.id),
  version: integer("version").notNull(),
  contentHash: varchar("content_hash", { length: 64 }).notNull(),
  content: text("content"),
  changeSummary: text("change_summary"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Extraction Jobs for tracking processing
export const extractionJobs = pgTable("extraction_jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sourceId: varchar("source_id", { length: 255 }).notNull(),
  jobId: varchar("job_id", { length: 255 }).notNull().unique(),
  status: varchar("status", { length: 50 }).notNull(), // 'pending', 'running', 'completed', 'failed'
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  documentsProcessed: integer("documents_processed").default(0),
  errorMessage: text("error_message"),
  metadata: jsonb("metadata"),
});

// Zod schemas for data sources
export const insertDataSourceSchema = createInsertSchema(dataSources);
export const insertDocumentSchema = createInsertSchema(documents);
export const insertContentVersionSchema = createInsertSchema(contentVersions);
export const insertExtractionJobSchema = createInsertSchema(extractionJobs);

export type DataSource = typeof dataSources.$inferSelect;
export type Document = typeof documents.$inferSelect;
export type ContentVersion = typeof contentVersions.$inferSelect;
export type ExtractionJob = typeof extractionJobs.$inferSelect;

export type InsertDataSource = z.infer<typeof insertDataSourceSchema>;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type InsertContentVersion = z.infer<typeof insertContentVersionSchema>;
export type InsertExtractionJob = z.infer<typeof insertExtractionJobSchema>;

// RAH-YAB specific types
export interface ProcessingPhase {
  name: string;
  status: "pending" | "active" | "completed" | "failed";
  startTime?: string;
  endTime?: string;
  data?: any;
}

export interface EngineeredSolution {
  title: string;
  steps: string[];
}

export interface EvidenceDossier {
  title: string;
  sources: {
    url: string;
    title: string;
    summary: string;
    relevanceScore: number;
    isVerified: boolean;
  }[];
}

export interface RedTeamAnalysis {
  title: string;
  potentialFailures: string[];
  mitigationStrategies: string[];
}

export interface VisualNode {
  id: string;
  label: string;
  type: "protocol" | "tool" | "vulnerability" | "concept" | "solution";
  details: string;
  centrality: number;
}

export interface VisualEdge {
  from: string;
  to: string;
  label: string;
}

export interface VisualData {
  nodes: VisualNode[];
  edges: VisualEdge[];
}

export interface RAHYABResult {
  executiveSummary: string;
  engineeredSolution: EngineeredSolution;
  evidenceDossier: EvidenceDossier;
  redTeamAnalysis: RedTeamAnalysis;
  visualData: VisualData;
}
