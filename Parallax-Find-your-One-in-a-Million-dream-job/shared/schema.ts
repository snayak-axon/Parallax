import { pgTable, text, serial, integer, boolean, timestamp, varchar, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
// Profile/Resume storage
export const profiles = pgTable("profiles", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  content: text("content"), // Aggregated resume content
  skills: text("skills").array(),
  experience: text("experience").array(),
  roles: text("roles").array(),
  domains: text("domains").array(),
  companies: text("companies").array(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Boolean search criteria
export const searchQueries = pgTable("search_queries", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  query1: text("query1").notNull(),
  query2: text("query2").notNull(),
  query3: text("query3").notNull(),
  lastRunAt: timestamp("last_run_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Ranked job results
export const rankedJobs = pgTable("ranked_jobs", {
  id: serial("id").primaryKey(),
  queryId: integer("query_id").notNull(),
  title: text("title").notNull(),
  company: text("company").notNull(),
  location: text("location").notNull(),
  alternateLocations: text("alternate_locations").array(),
  description: text("description").notNull(),
  url: text("url").notNull(),
  matchPercentage: integer("match_percentage").notNull(),
  matchReason: text("match_reason").notNull(),
  gap: text("gap").notNull(),
  salaryMin: integer("salary_min"),
  salaryMax: integer("salary_max"),
  salaryCurrency: text("salary_currency"),
  salaryPeriod: text("salary_period"),
  postedAt: timestamp("posted_at").notNull(),
  detectedAt: timestamp("detected_at").defaultNow(),
});

// Relations
export const searchQueriesRelations = relations(searchQueries, ({ many }) => ({
  rankedJobs: many(rankedJobs),
}));

export const rankedJobsRelations = relations(rankedJobs, ({ one }) => ({
  query: one(searchQueries, {
    fields: [rankedJobs.queryId],
    references: [searchQueries.id],
  }),
}));

// Schemas & Types
export const insertProfileSchema = createInsertSchema(profiles).omit({ id: true, userId: true, updatedAt: true });
export const insertSearchQuerySchema = createInsertSchema(searchQueries).omit({ id: true, userId: true, lastRunAt: true, createdAt: true });
export const insertRankedJobSchema = createInsertSchema(rankedJobs).omit({ id: true, detectedAt: true });

export type Profile = typeof profiles.$inferSelect;
export type SearchQuery = typeof searchQueries.$inferSelect;
export type RankedJob = typeof rankedJobs.$inferSelect;
