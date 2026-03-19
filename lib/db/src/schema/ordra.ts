import { pgTable, uuid, text, boolean, integer, date, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(),
  fullName: text("full_name"),
  country: text("country"),
  lifeSituation: jsonb("life_situation"),
  onboardingComplete: boolean("onboarding_complete").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const documents = pgTable("documents", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => profiles.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: text("type"),
  category: text("category"),
  expiryDate: date("expiry_date"),
  renewalDate: text("renewal_date"),
  noticePeriodDays: integer("notice_period_days"),
  notes: text("notes"),
  aiSummary: text("ai_summary"),
  aiFlags: jsonb("ai_flags"),
  aiKeyTerms: jsonb("ai_key_terms"),
  overallRisk: text("overall_risk"),
  fileUrl: text("file_url"),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const contracts = pgTable("contracts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => profiles.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  aiSummary: text("ai_summary"),
  aiFlags: jsonb("ai_flags"),
  aiKeyTerms: jsonb("ai_key_terms"),
  overallRisk: text("overall_risk"),
  fileUrl: text("file_url"),
  analyzedAt: timestamp("analyzed_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const healthCheckups = pgTable("health_checkups", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => profiles.id, { onDelete: "cascade" }),
  checkupType: text("checkup_type").notNull(),
  lastVisitDate: date("last_visit_date"),
  recommendedIntervalMonths: integer("recommended_interval_months").default(12),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const alerts = pgTable("alerts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => profiles.id, { onDelete: "cascade" }),
  relatedDocumentId: uuid("related_document_id").references(() => documents.id, { onDelete: "cascade" }),
  relatedCheckupId: uuid("related_checkup_id").references(() => healthCheckups.id, { onDelete: "cascade" }),
  alertType: text("alert_type"),
  message: text("message"),
  isRead: boolean("is_read").default(false),
  dueDate: date("due_date"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertProfileSchema = createInsertSchema(profiles);
export const insertDocumentSchema = createInsertSchema(documents);
export const insertContractSchema = createInsertSchema(contracts);
export const insertHealthCheckupSchema = createInsertSchema(healthCheckups);
export const insertAlertSchema = createInsertSchema(alerts);

export type Profile = typeof profiles.$inferSelect;
export type InsertProfile = z.infer<typeof insertProfileSchema>;
export type Document = typeof documents.$inferSelect;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Contract = typeof contracts.$inferSelect;
export type InsertContract = z.infer<typeof insertContractSchema>;
export type HealthCheckup = typeof healthCheckups.$inferSelect;
export type InsertHealthCheckup = z.infer<typeof insertHealthCheckupSchema>;
export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = z.infer<typeof insertAlertSchema>;
