import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { insertSearchQuerySchema } from "@shared/schema";
import { z } from "zod";
import { precomputeProfile, scoreJob } from "./matching-engine";

const PUBLIC_USER_ID = "personal_user";

const ADZUNA_APP_ID = process.env.ADZUNA_APP_ID;
const ADZUNA_API_KEY = process.env.ADZUNA_API_KEY;
const ADZUNA_COUNTRY = "us";
const JSEARCH_API_KEY = process.env.JSEARCH_API_KEY;
const SERPAPI_API_KEY = process.env.SERPAPI_API_KEY;

type SearchProvider = "adzuna" | "jsearch" | "serpapi";

interface NormalizedJob {
  title: string;
  company: string;
  location: string;
  description: string;
  url: string;
  postedAt: Date;
  id: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string | null;
  salaryPeriod?: string | null;
}

function extractSearchKeywords(booleanQuery: string): string {
  let cleaned = booleanQuery
    .replace(/\bAND\b/gi, " ")
    .replace(/\bOR\b/gi, " ")
    .replace(/\bNOT\s+\S+/gi, "")
    .replace(/[()]/g, " ")
    .replace(/"/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const words = cleaned.split(" ").filter(w => w.length > 2);
  return words.slice(0, 6).join(" ");
}

function cleanHtml(text: string): string {
  return text
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// ─── Adzuna ───

interface AdzunaJob {
  id: string;
  title: string;
  description: string;
  redirect_url: string;
  created: string;
  location: { area?: string[]; display_name?: string };
  company?: { display_name?: string };
  salary_min?: number;
  salary_max?: number;
  salary_is_predicted?: string;
}

async function fetchAdzunaJobs(query: string, maxDaysOld: number = 3): Promise<AdzunaJob[]> {
  if (!ADZUNA_APP_ID || !ADZUNA_API_KEY) {
    throw new Error("Adzuna API credentials not configured. Set ADZUNA_APP_ID and ADZUNA_API_KEY.");
  }

  const params = new URLSearchParams({
    app_id: ADZUNA_APP_ID,
    app_key: ADZUNA_API_KEY,
    results_per_page: "50",
    what: query,
    max_days_old: String(maxDaysOld),
    sort_by: "relevance",
    "content-type": "application/json",
  });

  const allResults: AdzunaJob[] = [];
  const pagesToFetch = 10;
  for (let page = 1; page <= pagesToFetch; page++) {
    const url = `https://api.adzuna.com/v1/api/jobs/${ADZUNA_COUNTRY}/search/${page}?${params.toString()}`;
    if (page === 1) console.log(`[Adzuna] Searching: "${query}" (max ${maxDaysOld} days old, fetching up to ${pagesToFetch} pages)`);
    const response = await fetch(url);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Adzuna API error page ${page}: ${response.status} - ${errorText}`);
      if (response.status === 401 || response.status === 403) {
        throw new Error("Adzuna API authentication failed. Please check your App ID and API Key.");
      }
      if (page === 1) throw new Error(`Adzuna API returned status ${response.status}`);
      break;
    }

    const data = (await response.json()) as { results: AdzunaJob[]; count: number };
    if (page === 1) console.log(`[Adzuna] Found ${data.count} total results for "${query}"`);
    if (!data.results || data.results.length === 0) break;
    allResults.push(...data.results);
    if (allResults.length >= 500) break;
  }
  console.log(`[Adzuna] Fetched ${allResults.length} jobs total`);
  return allResults;
}

async function fetchAdzunaWithFallback(query: string): Promise<NormalizedJob[]> {
  let results = await fetchAdzunaJobs(query, 3);

  if (results.length === 0) {
    console.log(`[Adzuna] No results in 3 days, trying 7 days...`);
    results = await fetchAdzunaJobs(query, 7);
  }

  if (results.length === 0) {
    const simplified = query.split(" ").slice(0, 3).join(" ");
    if (simplified !== query) {
      console.log(`[Adzuna] Trying simplified query: "${simplified}"`);
      results = await fetchAdzunaJobs(simplified, 7);
    }
  }

  return results.map(job => ({
    title: cleanHtml(job.title || "Untitled Position"),
    company: cleanHtml(job.company?.display_name || "Company Not Listed"),
    location: cleanHtml(job.location?.display_name || "Location Not Specified"),
    description: cleanHtml(job.description || "").slice(0, 500),
    url: job.redirect_url || "#",
    postedAt: job.created ? new Date(job.created) : new Date(),
    id: job.id || job.redirect_url,
    salaryMin: job.salary_min ? Math.round(job.salary_min) : null,
    salaryMax: job.salary_max ? Math.round(job.salary_max) : null,
    salaryCurrency: (job.salary_min || job.salary_max) ? "USD" : null,
    salaryPeriod: (job.salary_min || job.salary_max) ? "year" : null,
  }));
}

// ─── JSearch (RapidAPI) ───

interface JSearchJob {
  job_id: string;
  job_title: string;
  employer_name: string;
  job_city?: string;
  job_state?: string;
  job_country?: string;
  job_description?: string;
  job_apply_link?: string;
  job_posted_at_datetime_utc?: string;
  job_is_remote?: boolean;
  job_min_salary?: number | null;
  job_max_salary?: number | null;
  job_salary_currency?: string | null;
  job_salary_period?: string | null;
}

async function fetchJSearchJobs(query: string, datePosted: string = "3days"): Promise<JSearchJob[]> {
  if (!JSEARCH_API_KEY) {
    throw new Error("JSearch API key not configured. Set JSEARCH_API_KEY.");
  }

  const params = new URLSearchParams({
    query,
    page: "1",
    num_pages: "5",
    date_posted: datePosted,
  });

  const url = `https://jsearch.p.rapidapi.com/search?${params.toString()}`;
  console.log(`[JSearch] Searching: "${query}" (date_posted=${datePosted})`);

  const response = await fetch(url, {
    headers: {
      "X-RapidAPI-Key": JSEARCH_API_KEY,
      "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`JSearch API error: ${response.status} - ${errorText}`);
    if (response.status === 401 || response.status === 403) {
      throw new Error("JSearch API authentication failed. Please check your RapidAPI key.");
    }
    throw new Error(`JSearch API returned status ${response.status}`);
  }

  const data = (await response.json()) as { status: string; data: JSearchJob[] };
  console.log(`[JSearch] Found ${data.data?.length || 0} results for "${query}"`);
  return data.data || [];
}

async function fetchJSearchWithFallback(query: string): Promise<NormalizedJob[]> {
  let results = await fetchJSearchJobs(query, "3days");

  if (results.length === 0) {
    console.log(`[JSearch] No results in 3 days, trying week...`);
    results = await fetchJSearchJobs(query, "week");
  }

  if (results.length === 0) {
    const simplified = query.split(" ").slice(0, 3).join(" ");
    if (simplified !== query) {
      console.log(`[JSearch] Trying simplified query: "${simplified}"`);
      results = await fetchJSearchJobs(simplified, "week");
    }
  }

  return results.map(job => {
    const locationParts = [job.job_city, job.job_state, job.job_country].filter(Boolean);
    const location = locationParts.length > 0 ? locationParts.join(", ") : (job.job_is_remote ? "Remote" : "Location Not Specified");

    return {
      title: cleanHtml(job.job_title || "Untitled Position"),
      company: cleanHtml(job.employer_name || "Company Not Listed"),
      location: cleanHtml(location),
      description: cleanHtml(job.job_description || "").slice(0, 500),
      url: job.job_apply_link || "#",
      postedAt: job.job_posted_at_datetime_utc ? new Date(job.job_posted_at_datetime_utc) : new Date(),
      id: job.job_id,
      salaryMin: job.job_min_salary ? Math.round(job.job_min_salary) : null,
      salaryMax: job.job_max_salary ? Math.round(job.job_max_salary) : null,
      salaryCurrency: job.job_salary_currency || ((job.job_min_salary || job.job_max_salary) ? "USD" : null),
      salaryPeriod: job.job_salary_period || ((job.job_min_salary || job.job_max_salary) ? "year" : null),
    };
  });
}

// ─── SerpApi (Google Jobs) ───

interface SerpApiJob {
  job_id: string;
  title: string;
  company_name: string;
  location: string;
  description?: string;
  via?: string;
  extensions?: string[];
  detected_extensions?: {
    posted_at?: string;
    schedule_type?: string;
    salary?: string;
  };
  job_highlights?: { title: string; items: string[] }[];
  apply_options?: { link: string }[];
}

async function fetchSerpApiJobs(query: string): Promise<SerpApiJob[]> {
  if (!SERPAPI_API_KEY) {
    throw new Error("SerpApi API key not configured. Set SERPAPI_API_KEY.");
  }

  const allResults: SerpApiJob[] = [];
  const maxPages = 5;

  for (let page = 0; page < maxPages; page++) {
    const params = new URLSearchParams({
      engine: "google_jobs",
      q: query,
      api_key: SERPAPI_API_KEY,
      hl: "en",
      gl: "us",
      start: String(page * 10),
    });

    const url = `https://serpapi.com/search?${params.toString()}`;
    if (page === 0) console.log(`[SerpApi] Searching: "${query}" (fetching up to ${maxPages} pages)`);

    const response = await fetch(url);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`SerpApi error page ${page}: ${response.status} - ${errorText}`);
      if (response.status === 401 || response.status === 403) {
        throw new Error("SerpApi authentication failed. Please check your API key.");
      }
      if (page === 0) throw new Error(`SerpApi returned status ${response.status}`);
      break;
    }

    const data = (await response.json()) as { jobs_results?: SerpApiJob[]; error?: string };

    if (data.error) {
      console.error(`SerpApi error response: ${data.error}`);
      if (page === 0) throw new Error(`SerpApi error: ${data.error}`);
      break;
    }

    if (!data.jobs_results || data.jobs_results.length === 0) break;
    allResults.push(...data.jobs_results);
    if (allResults.length >= 500) break;
  }

  console.log(`[SerpApi] Fetched ${allResults.length} jobs total for "${query}"`);
  return allResults;
}

function parseSerpApiSalary(job: SerpApiJob): { min: number | null; max: number | null; period: string | null } {
  let salaryText = job.detected_extensions?.salary || "";

  if (!salaryText) {
    const salaryExt = (job.extensions || []).find(e => /\$[\d,]+/.test(e));
    if (salaryExt) salaryText = salaryExt;
  }

  if (!salaryText && job.job_highlights) {
    for (const section of job.job_highlights) {
      for (const item of section.items || []) {
        const match = item.match(/\$[\d,]+(?:\.\d+)?(?:\s*[-–to]+\s*\$[\d,]+(?:\.\d+)?)?/);
        if (match) { salaryText = match[0]; break; }
      }
      if (salaryText) break;
    }
  }

  if (!salaryText) return { min: null, max: null, period: null };

  const amounts = salaryText.match(/\$[\d,]+(?:\.\d+)?/g)?.map(s => parseFloat(s.replace(/[$,]/g, ""))) || [];
  if (amounts.length === 0) return { min: null, max: null, period: null };

  const isHourly = /hour|hr|\/hr/i.test(salaryText);
  const period = isHourly ? "hour" : "year";

  return {
    min: Math.round(amounts[0]),
    max: amounts.length > 1 ? Math.round(amounts[amounts.length - 1]) : null,
    period,
  };
}

async function fetchSerpApiWithFallback(query: string): Promise<NormalizedJob[]> {
  let results = await fetchSerpApiJobs(query);

  if (results.length === 0) {
    const simplified = query.split(" ").slice(0, 3).join(" ");
    if (simplified !== query) {
      console.log(`[SerpApi] Trying simplified query: "${simplified}"`);
      results = await fetchSerpApiJobs(simplified);
    }
  }

  return results.map(job => {
    const applyUrl = job.apply_options?.[0]?.link || "#";
    const salary = parseSerpApiSalary(job);

    return {
      title: cleanHtml(job.title || "Untitled Position"),
      company: cleanHtml(job.company_name || "Company Not Listed"),
      location: cleanHtml(job.location || "Location Not Specified"),
      description: cleanHtml(job.description || "").slice(0, 500),
      url: applyUrl,
      postedAt: new Date(),
      id: job.job_id || `${job.title}-${job.company_name}`,
      salaryMin: salary.min,
      salaryMax: salary.max,
      salaryCurrency: salary.min ? "USD" : null,
      salaryPeriod: salary.period,
    };
  });
}

// ─── Scoring (ATS-style matching engine in ./matching-engine.ts) ───

// ─── Deduplication ───

interface ScoredJob {
  title: string;
  company: string;
  location: string;
  alternateLocations?: string[];
  description: string;
  url: string;
  matchPercentage: number;
  matchReason: string;
  gap: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string | null;
  salaryPeriod?: string | null;
  postedAt: Date;
}

function normalizeForGrouping(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function deduplicateJobsByLocation(jobs: ScoredJob[]): ScoredJob[] {
  const groups = new Map<string, ScoredJob[]>();

  for (const job of jobs) {
    const key = `${normalizeForGrouping(job.title)}__${normalizeForGrouping(job.company)}`;
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)!.push(job);
  }

  const result: ScoredJob[] = [];

  for (const group of groups.values()) {
    if (group.length === 1) {
      group[0].alternateLocations = [];
      result.push(group[0]);
      continue;
    }

    group.sort((a, b) => {
      if (a.salaryMin && !b.salaryMin) return -1;
      if (!a.salaryMin && b.salaryMin) return 1;
      return b.matchPercentage - a.matchPercentage;
    });
    const primary = { ...group[0] };
    const allLocations = [...new Set(group.map(j => j.location))];
    primary.location = allLocations[0];
    primary.alternateLocations = allLocations.slice(1);

    console.log(`[Dedup] Merged ${group.length} postings for "${primary.title}" at ${primary.company} into 1 (${allLocations.length} locations)`);
    result.push(primary);
  }

  return result;
}

// ─── Search orchestration ───

async function fetchJobsFromProvider(provider: SearchProvider, keywords: string): Promise<NormalizedJob[]> {
  switch (provider) {
    case "adzuna":
      return fetchAdzunaWithFallback(keywords);
    case "jsearch":
      return fetchJSearchWithFallback(keywords);
    case "serpapi":
      return fetchSerpApiWithFallback(keywords);
    default:
      throw new Error(`Unknown search provider: ${provider}`);
  }
}

async function performRealSearch(
  userId: string,
  queries: { query1: string; query2: string; query3: string },
  provider: SearchProvider = "adzuna"
) {
  const profile = await storage.getProfile(userId);
  const queryRecord = await storage.saveSearchQuery(userId, queries);

  const activeQueries = [queries.query1, queries.query2, queries.query3].filter(q => q.trim().length > 0);

  const allJobs: NormalizedJob[] = [];
  const seenIds = new Set<string>();

  for (const q of activeQueries) {
    try {
      const keywords = extractSearchKeywords(q);
      const jobs = await fetchJobsFromProvider(provider, keywords);
      for (const job of jobs) {
        if (!seenIds.has(job.id)) {
          seenIds.add(job.id);
          allJobs.push(job);
        }
      }
    } catch (err) {
      console.error(`[${provider}] search error for query "${q}":`, err);
    }
  }

  if (allJobs.length === 0) {
    return [];
  }

  const precomputed = precomputeProfile(profile);
  console.log(`[Scoring] Using ATS matching engine on ${allJobs.length} jobs (profile: ${precomputed.hasProfile ? 'loaded' : 'none'})`);

  const scoredJobs: ScoredJob[] = allJobs.map((job) => {
    const { matchPercentage, matchReason, gap } = scoreJob(
      { title: job.title, company: job.company, description: job.description },
      precomputed
    );
    return {
      title: job.title,
      company: job.company,
      location: job.location,
      description: job.description,
      url: job.url,
      matchPercentage,
      matchReason,
      gap,
      salaryMin: job.salaryMin,
      salaryMax: job.salaryMax,
      salaryCurrency: job.salaryCurrency,
      salaryPeriod: job.salaryPeriod,
      postedAt: job.postedAt,
    };
  });

  const deduped = deduplicateJobsByLocation(scoredJobs);
  deduped.sort((a, b) => b.matchPercentage - a.matchPercentage);
  const top50 = deduped.slice(0, 50);

  return await storage.saveRankedJobs(queryRecord.id, top50);
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.get(api.profile.get.path, async (_req, res) => {
    const profile = await storage.getProfile(PUBLIC_USER_ID);
    if (!profile) return res.status(404).json({ message: "No profile found. Upload a resume to get started." });
    res.json(profile);
  });

  app.post(api.profile.update.path, async (req, res) => {
    try {
      const profile = await storage.updateProfile(PUBLIC_USER_ID, req.body);
      res.json(profile);
    } catch (err) {
      res.status(400).json({ message: "Failed to update profile" });
    }
  });

  app.post(api.profile.uploadResume.path, async (_req, res) => {
    const mockParsed = {
      content: "Sribatsa Nayak - Director of Business Systems | GTM Strategy & Intelligent Automation. 15+ years experience architecting and scaling Salesforce-centric GTM ecosystems. Expert in Lead-to-Cash (L2C), Salesforce CPQ & Billing, and NetSuite. Recent roles at Axon Enterprise, Cisco Systems, and ServiceNow.",
      skills: [
        "Salesforce CPQ & Billing",
        "NetSuite Billing",
        "Hub-and-Spoke Architecture",
        "Lead-to-Cash (L2C) Optimization",
        "Intelligent Automation",
        "Oracle Cloud",
        "Marketo Integration",
        "APIs/Middleware",
        "Change Management",
        "Data Model Design"
      ],
      experience: [
        "15+ years Senior Leadership in Business Systems",
        "Lead-to-Cash (L2C) end-to-end lifecycle ownership",
        "Enterprise-scale GTM ecosystem architecture",
        "M&A systems integration for major acquisitions",
        "Established strict System Governance and technical debt reduction"
      ],
      roles: [
        "Director of Business Systems",
        "Principal Business Systems Leader",
        "Consultant GTM Lead",
        "Staff Manager - Revenue Systems and Analytics",
        "Lead Systems Owner"
      ],
      domains: [
        "GTM Strategy",
        "Revenue Operations",
        "Business Systems",
        "Intelligent Automation",
        "SaaS / Enterprise Software"
      ],
      companies: [
        "Axon Enterprise",
        "Cisco Systems",
        "ServiceNow",
        "TCS Ltd"
      ]
    };

    await storage.clearUserData(PUBLIC_USER_ID);

    const profile = await storage.updateProfile(PUBLIC_USER_ID, mockParsed);
    res.json({ message: "Resume processed successfully", parsed: profile });
  });

  app.post(api.search.perform.path, async (req, res) => {
    try {
      const { searchProvider, ...queryFields } = req.body;
      const input = insertSearchQuerySchema.parse(queryFields);
      if (!input.query1 && !input.query2 && !input.query3) {
        return res.status(400).json({ message: "At least one search query is required" });
      }
      const provider: SearchProvider = (["adzuna", "jsearch", "serpapi"].includes(searchProvider) ? searchProvider : "adzuna") as SearchProvider;
      const results = await performRealSearch(PUBLIC_USER_ID, input, provider);
      if (results.length === 0) {
        return res.json({ message: "No jobs found matching your criteria. Try using simpler or broader search terms.", results: [] });
      }
      res.json(results);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join('.') });
      }
      console.error("Search error:", err);
      res.status(500).json({ message: err.message || "Search failed" });
    }
  });

  app.get(api.search.latest.path, async (_req, res) => {
    const results = await storage.getLatestRankedJobs(PUBLIC_USER_ID);
    res.json(results);
  });

  app.post("/api/reset", async (req, res) => {
    try {
      await storage.clearUserData(PUBLIC_USER_ID);
      if (req.session) {
        req.session.destroy((err) => {
          if (err) console.warn("Session destroy error:", err);
        });
      }
      console.log("Session Cleared");
      res.json({ message: "All data reset successfully" });
    } catch (err) {
      res.status(500).json({ message: "Failed to reset data" });
    }
  });

  return httpServer;
}
