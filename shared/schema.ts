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
