import { sql } from "drizzle-orm";
import { pgTable, text, varchar, json, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const scanSessions = pgTable("scan_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  domain: text("domain").notNull(),
  baseUrl: text("base_url").notNull(),
  status: text("status").notNull().default("pending"), // pending, running, completed, failed
  configuration: json("configuration").$type<ScanConfiguration>(),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  statistics: json("statistics").$type<ScanStatistics>(),
});

export const vulnerabilities = pgTable("vulnerabilities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").references(() => scanSessions.id),
  type: text("type").notNull(), // xss, sqli, csrf, directory_traversal, etc.
  severity: text("severity").notNull(), // critical, high, medium, low
  location: text("location").notNull(),
  parameter: text("parameter"),
  payload: text("payload"),
  description: text("description").notNull(),
  impact: text("impact").notNull(),
  remediation: text("remediation").notNull(),
  proofOfConcept: text("proof_of_concept"),
  cvssScore: integer("cvss_score"),
  owaspCategory: text("owasp_category"),
  cweId: text("cwe_id"),
  discoveredAt: timestamp("discovered_at").defaultNow(),
});

export const discoveryResults = pgTable("discovery_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").references(() => scanSessions.id),
  type: text("type").notNull(), // url, shadow_dom, js_resource, global_var
  path: text("path").notNull(),
  method: text("method"),
  parameters: json("parameters").$type<string[]>(),
  metadata: json("metadata").$type<Record<string, any>>(),
  discoveredAt: timestamp("discovered_at").defaultNow(),
});

export const automationTasks = pgTable("automation_tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").references(() => scanSessions.id),
  taskType: text("task_type").notNull(), // form_fuzzing, auth_testing, cookie_manipulation
  targetUrl: text("target_url").notNull(),
  status: text("status").notNull().default("queued"), // queued, running, completed, failed
  browserSession: text("browser_session"),
  script: text("script"),
  results: json("results").$type<Record<string, any>>(),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
});

// TypeScript types
export interface ScanConfiguration {
  baseUrl: string;
  scope: 'current_domain' | 'include_subdomains' | 'custom';
  modules: {
    xss: boolean;
    sqli: boolean;
    csrf: boolean;
    directoryTraversal: boolean;
    authBypass: boolean;
    sensitiveData: boolean;
  };
  crawlDepth: number;
  requestDelay: number;
  followRedirects: boolean;
  generatePoc: boolean;
}

export interface ScanStatistics {
  urlsScanned: number;
  vulnerabilitiesFound: number;
  timeElapsed: number;
  requestsSent: number;
  responsesCaptured: number;
  errorCount: number;
}

export interface VulnerabilityMetrics {
  critical: number;
  high: number;
  medium: number;
  low: number;
  total: number;
}

// Zod schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertScanSessionSchema = createInsertSchema(scanSessions).pick({
  domain: true,
  baseUrl: true,
  configuration: true,
});

export const insertVulnerabilitySchema = createInsertSchema(vulnerabilities).omit({
  id: true,
  discoveredAt: true,
});

export const insertDiscoveryResultSchema = createInsertSchema(discoveryResults).omit({
  id: true,
  discoveredAt: true,
});

export const insertAutomationTaskSchema = createInsertSchema(automationTasks).omit({
  id: true,
  startedAt: true,
  completedAt: true,
});

export const scanConfigurationSchema = z.object({
  baseUrl: z.string().url(),
  scope: z.enum(['current_domain', 'include_subdomains', 'custom']),
  modules: z.object({
    xss: z.boolean(),
    sqli: z.boolean(),
    csrf: z.boolean(),
    directoryTraversal: z.boolean(),
    authBypass: z.boolean(),
    sensitiveData: z.boolean(),
  }),
  crawlDepth: z.number().min(1).max(10),
  requestDelay: z.number().min(0),
  followRedirects: z.boolean(),
  generatePoc: z.boolean(),
});

// Type exports
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type ScanSession = typeof scanSessions.$inferSelect;
export type Vulnerability = typeof vulnerabilities.$inferSelect;
export type DiscoveryResult = typeof discoveryResults.$inferSelect;
export type AutomationTask = typeof automationTasks.$inferSelect;

// Re-export IStorage from server/storage for consistency
export type { IStorage } from "../server/storage";
