# Overview

This is a **personal job search and ranking application** that helps users find relevant jobs based on their profile/resume and search criteria. Users can upload resumes, set up boolean search queries, and receive ranked job results from multiple job APIs (Adzuna, JSearch, SerpApi) with match percentages, match reasons, and gap analysis. Jobs with the same title/company are deduplicated across locations. No authentication required — this is a single-user personal tool.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript (non-RSC, SPA)
- **Build Tool**: Vite with HMR in development, static build for production
- **Styling**: Tailwind CSS with CSS variables for theming, custom fonts (Outfit for display, Plus Jakarta Sans for body)
- **Component Library**: shadcn/ui (new-york style) with Radix UI primitives — extensive set of pre-built components in `client/src/components/ui/`
- **State Management**: TanStack React Query for server state, React hooks for local state
- **Forms**: react-hook-form with @hookform/resolvers and Zod validation
- **Path Aliases**: `@/` maps to `client/src/`, `@shared/` maps to `shared/`
- **Routing**: Currently single-page (just Home component), no client-side router installed

## Backend Architecture
- **Framework**: Express.js running on Node with TypeScript (via tsx)
- **HTTP Server**: Node's `createServer` wrapping Express
- **API Pattern**: REST endpoints under `/api/` prefix, with a typed route contract in `shared/routes.ts`
- **Development**: Vite dev server middleware proxied through Express (`server/vite.ts`)
- **Production**: Client built to `dist/public/`, server bundled to `dist/index.cjs` via esbuild
- **Build Script**: Custom `script/build.ts` using both Vite (client) and esbuild (server) with an allowlist of deps to bundle

## Data Storage
- **Database**: PostgreSQL (required via `DATABASE_URL` environment variable)
- **ORM**: Drizzle ORM with `drizzle-zod` for schema-to-Zod validation
- **Schema Location**: `shared/schema.ts` — contains three main tables:
  - `profiles` — user profile/resume data (skills, experience, roles, domains, companies)
  - `searchQueries` — boolean search criteria (3 query fields per search)
  - `rankedJobs` — ranked job results with match percentage, reason, and gaps
- **Auth Schema**: `shared/models/auth.ts` — sessions and users tables for Replit Auth
- **Migrations**: Drizzle Kit with `drizzle-kit push` for schema sync (migrations output to `./migrations`)
- **Storage Layer**: `server/storage.ts` implements `IStorage` interface with `DatabaseStorage` class

## Authentication
- **Method**: Replit Auth via OpenID Connect (OIDC)
- **Session Store**: PostgreSQL-backed sessions using `connect-pg-simple`
- **Implementation**: Located in `server/replit_integrations/auth/` with Passport.js strategy
- **Current State**: Auth infrastructure exists but the main app routes use a hardcoded `PUBLIC_USER_ID = "personal_user"` — suggesting auth may not be fully wired up for all routes yet

## API Endpoints
- `GET /api/profile` — fetch user profile
- `POST /api/profile` — update user profile
- `POST /api/profile/resume` — upload and parse resume (multipart form)
- `POST /api/search` — perform ranked job search with 3 boolean queries and searchProvider ("adzuna"|"jsearch"|"serpapi")
- `GET /api/search/latest` — get latest ranked job results
- `POST /api/reset` — clear all user data (profile, queries, ranked jobs)

## Key Design Decisions
1. **Shared types between client and server**: The `shared/` directory contains schema definitions, route contracts, and validation schemas used by both sides, ensuring type safety across the stack.
2. **Multi-provider job search**: `server/routes.ts` integrates three providers — Adzuna, JSearch (RapidAPI), and SerpApi (Google Jobs). All normalize to a common `NormalizedJob` interface before scoring. Each provider fetches up to ~500 results (Adzuna: 10 pages x 50; JSearch: 5 pages; SerpApi: 5 pages x 10).
3. **ATS-style matching engine** (`server/matching-engine.ts`): Modern scoring using TF-IDF cosine similarity (20%), synonym-expanded skill matching (25%), must-have skill extraction (20%), role matching with title bonus (12%), domain matching (8%), seniority alignment (5%), recency weighting (5%), and company bonus (5%). Uses the `natural` npm package for TF-IDF. Profile is precomputed once per search, then each job is scored. Synonym map covers common tech terms (CRM=Salesforce, developer=engineer, etc.). Must-have skills extracted from "required"/"must have" patterns in job descriptions.
3. **Search fallback strategy**: Provider-specific fallbacks (Adzuna: 3→7 days; JSearch: 3days→week; SerpApi: simplified query). All providers simplify queries on fallback.
4. **Job deduplication**: Jobs with the same title/company across different locations are deduplicated into a single row. Alternate locations are available via dropdown in the UI.
5. **Top 50 with pagination**: After scoring and dedup, top 50 results are saved to DB. Frontend paginates 10 per page (5 pages max), sorted by match score descending.
6. **Contract-first API design**: `shared/routes.ts` defines API contracts with Zod schemas for inputs and responses, used by both client hooks and server handlers.
7. **No authentication**: Uses a hardcoded `PUBLIC_USER_ID = "personal_user"` for all database operations. This is a private personal tool.
8. **Reset All**: Light orange button in sticky header with Radiation icon. Clicking triggers a fade-out animation before clearing all data (profile, queries, ranked jobs).

# External Dependencies

- **PostgreSQL**: Required database, connected via `DATABASE_URL` environment variable
- **Adzuna API**: Default job search provider. Requires `ADZUNA_APP_ID` and `ADZUNA_API_KEY` environment variables. Searches US jobs by default.
- **JSearch API**: Alternative provider via RapidAPI. Requires `JSEARCH_API_KEY` (RapidAPI key). May return 403 if not subscribed.
- **SerpApi**: Google Jobs provider. Requires `SERPAPI_API_KEY`. Returns rich job data with multiple locations.
- **Google Fonts**: Outfit, Plus Jakarta Sans, DM Sans, Fira Code, Geist Mono, Architects Daughter loaded via CDN
- **Replit Vite Plugins**: `@replit/vite-plugin-runtime-error-modal`, `@replit/vite-plugin-cartographer`, `@replit/vite-plugin-dev-banner` for development experience