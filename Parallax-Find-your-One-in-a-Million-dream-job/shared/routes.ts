import { z } from 'zod';
import { insertProfileSchema, insertSearchQuerySchema, profiles, searchQueries, rankedJobs } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  profile: {
    get: {
      method: 'GET' as const,
      path: '/api/profile',
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    update: {
      method: 'POST' as const,
      path: '/api/profile',
      input: insertProfileSchema,
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    uploadResume: {
      method: 'POST' as const,
      path: '/api/profile/resume',
      responses: {
        200: z.object({ message: z.string(), parsed: z.custom<typeof profiles.$inferSelect>() }),
      },
    }
  },
  search: {
    perform: {
      method: 'POST' as const,
      path: '/api/search',
      input: insertSearchQuerySchema,
      responses: {
        200: z.array(z.custom<typeof rankedJobs.$inferSelect>()),
        400: errorSchemas.validation,
      },
    },
    latest: {
      method: 'GET' as const,
      path: '/api/search/latest',
      responses: {
        200: z.array(z.custom<typeof rankedJobs.$inferSelect>()),
      },
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
