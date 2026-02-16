import { db } from "./db";
import { 
  profiles, searchQueries, rankedJobs,
  type Profile, type SearchQuery, type RankedJob
} from "@shared/schema";
import { eq, desc, inArray } from "drizzle-orm";

export interface IStorage {
  // Profile
  getProfile(userId: string): Promise<Profile | undefined>;
  updateProfile(userId: string, profile: Partial<Profile>): Promise<Profile>;

  // Search
  saveSearchQuery(userId: string, query: any): Promise<SearchQuery>;
  saveRankedJobs(queryId: number, jobs: any[]): Promise<RankedJob[]>;
  getLatestRankedJobs(userId: string): Promise<RankedJob[]>;
  clearUserData(userId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getProfile(userId: string): Promise<Profile | undefined> {
    const [item] = await db.select().from(profiles).where(eq(profiles.userId, userId));
    return item;
  }

  async updateProfile(userId: string, profile: any): Promise<Profile> {
    const existing = await this.getProfile(userId);
    if (existing) {
      const [updated] = await db.update(profiles)
        .set({ ...profile, updatedAt: new Date() })
        .where(eq(profiles.userId, userId))
        .returning();
      return updated;
    } else {
      const [inserted] = await db.insert(profiles)
        .values({ ...profile, userId })
        .returning();
      return inserted;
    }
  }

  async saveSearchQuery(userId: string, query: any): Promise<SearchQuery> {
    const [item] = await db.insert(searchQueries)
      .values({ ...query, userId })
      .returning();
    return item;
  }

  async saveRankedJobs(queryId: number, jobs: any[]): Promise<RankedJob[]> {
    return await db.insert(rankedJobs)
      .values(jobs.map(j => ({ ...j, queryId })))
      .returning();
  }

  async getLatestRankedJobs(userId: string): Promise<RankedJob[]> {
    const [latestQuery] = await db.select()
      .from(searchQueries)
      .where(eq(searchQueries.userId, userId))
      .orderBy(desc(searchQueries.createdAt))
      .limit(1);
    
    if (!latestQuery) return [];

    return await db.select()
      .from(rankedJobs)
      .where(eq(rankedJobs.queryId, latestQuery.id))
      .orderBy(desc(rankedJobs.matchPercentage));
  }

  async clearUserData(userId: string): Promise<void> {
    const userQueries = await db
      .select({ id: searchQueries.id })
      .from(searchQueries)
      .where(eq(searchQueries.userId, userId));
    
    const queryIds = userQueries.map(q => q.id);
    
    if (queryIds.length > 0) {
      await db.delete(rankedJobs).where(inArray(rankedJobs.queryId, queryIds));
    }

    await db.delete(searchQueries).where(eq(searchQueries.userId, userId));
    await db.delete(profiles).where(eq(profiles.userId, userId));
  }
}

export const storage = new DatabaseStorage();
