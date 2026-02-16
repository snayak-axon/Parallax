import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Upload, Search, Briefcase, Target, AlertTriangle, ExternalLink, Loader2, FileText, Star, MapPin, Building2, ChevronDown, DollarSign, Calendar, Clock, Radiation, ChevronLeft, ChevronRight, HelpCircle, Brain, TrendingUp, Timer } from "lucide-react";
import { Link } from "wouter";
import nuclearIconPath from "@assets/Nuclear_symbol.svg_1770802815210.png";
import type { Profile, RankedJob } from "@shared/schema";

type SearchProvider = "adzuna" | "jsearch" | "serpapi";

function formatSalary(job: RankedJob): string | null {
  if (!job.salaryMin && !job.salaryMax) return null;
  const fmt = (n: number) => {
    if (n >= 1000) return `$${Math.round(n / 1000)}K`;
    return `$${n}`;
  };
  const period = job.salaryPeriod === "hour" ? "/hr" : "/yr";
  if (job.salaryMin && job.salaryMax && job.salaryMin !== job.salaryMax) {
    return `${fmt(job.salaryMin)} – ${fmt(job.salaryMax)}${period}`;
  }
  if (job.salaryMin) return `${fmt(job.salaryMin)}${period}`;
  if (job.salaryMax) return `${fmt(job.salaryMax)}${period}`;
  return null;
}

function formatPostingDate(postedAt: string | Date): string {
  const d = new Date(postedAt);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatPostingTime(postedAt: string | Date): string | null {
  const d = new Date(postedAt);
  const h = d.getUTCHours();
  const m = d.getUTCMinutes();
  if (h === 0 && m === 0) return null;
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" }) + " UTC";
}

const PROVIDER_LABELS: Record<SearchProvider, string> = {
  adzuna: "Adzuna",
  jsearch: "JSearch",
  serpapi: "SerpApi (Google Jobs)",
};

const JOBS_PER_PAGE = 10;

export default function Home() {
  const { toast } = useToast();
  const [query1, setQuery1] = useState("");
  const [query2, setQuery2] = useState("");
  const [query3, setQuery3] = useState("");
  const [searchProvider, setSearchProvider] = useState<SearchProvider>("adzuna");
  const [selectedLocations, setSelectedLocations] = useState<Record<number, string>>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [isResetting, setIsResetting] = useState(false);
  const [wipeCards, setWipeCards] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  const { data: profile, isLoading: profileLoading } = useQuery<Profile | null>({
    queryKey: ["/api/profile"],
    queryFn: async () => {
      try {
        const res = await fetch("/api/profile", { credentials: "include" });
        if (res.status === 404) return null;
        if (!res.ok) throw new Error("Failed to fetch profile");
        return res.json();
      } catch {
        return null;
      }
    },
  });

  const { data: latestJobs, isLoading: jobsLoading } = useQuery<RankedJob[]>({
    queryKey: ["/api/search/latest"],
  });

  const totalPages = latestJobs ? Math.ceil(latestJobs.length / JOBS_PER_PAGE) : 0;
  const paginatedJobs = latestJobs
    ? latestJobs.slice((currentPage - 1) * JOBS_PER_PAGE, currentPage * JOBS_PER_PAGE)
    : [];

  useEffect(() => {
    setCurrentPage(1);
  }, [latestJobs?.length]);

  const scrollToResults = useCallback(() => {
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("resume", file);
      const res = await fetch("/api/profile/resume", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Upload failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      toast({ title: "Resume processed", description: "Your skills and experience have been extracted." });
    },
    onError: () => {
      toast({ title: "Upload failed", description: "Something went wrong processing your resume.", variant: "destructive" });
    },
  });

  const searchMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/search", { query1, query2, query3, searchProvider });
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/search/latest"] });
      if (data.message && data.results?.length === 0) {
        toast({ title: "No jobs found", description: data.message });
      } else {
        const count = Array.isArray(data) ? data.length : 0;
        toast({ title: "Search complete", description: `Found ${count} matching job${count !== 1 ? "s" : ""} via ${PROVIDER_LABELS[searchProvider]}.` });
      }
    },
    onError: (err: any) => {
      toast({ title: "Search failed", description: err.message || "Could not perform job search.", variant: "destructive" });
    },
  });

  const [showBlast, setShowBlast] = useState(false);

  const handleReset = () => {
    setIsResetting(true);
    setShowBlast(true);
    setTimeout(async () => {
      try {
        await apiRequest("POST", "/api/reset", {});
        localStorage.clear();
        sessionStorage.clear();
        console.log("Session Cleared");
        console.log("Variables Reset");
        window.location.reload();
      } catch {
        setShowBlast(false);
        setIsResetting(false);
        toast({ title: "Reset failed", description: "Could not clear data.", variant: "destructive" });
      }
    }, 1000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadMutation.mutate(file);
  };

  const goToPage = (page: number) => {
    setCurrentPage(page);
    scrollToResults();
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <Briefcase className="h-7 w-7 text-primary" />
            <h1 className="text-2xl font-bold">Parallax</h1>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Link href="/how-it-works">
              <Button variant="ghost" data-testid="link-how-it-works">
                <HelpCircle className="h-4 w-4 mr-2" />
                How It Works
              </Button>
            </Link>
            <Button
              variant="outline"
              onClick={handleReset}
              disabled={isResetting}
              className="border-orange-300 dark:border-orange-700 bg-orange-50 dark:bg-orange-950/40 no-default-hover-elevate no-default-active-elevate transition-all duration-300"
              style={isResetting ? { transform: "scale(1.05)", boxShadow: "0 0 18px rgba(251,146,60,0.5)" } : {}}
              data-testid="button-reset-top"
            >
            <img
              src={nuclearIconPath}
              alt=""
              className={`h-4 w-4 mr-2 ${isResetting ? "animate-spin" : ""}`}
            />
            <span className="text-black dark:text-black">Reset All</span>
          </Button>
          </div>
        </div>
      </header>

      {showBlast && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center pointer-events-none" data-testid="nuclear-blast-overlay">
          <div className="absolute inset-0 bg-yellow-400 animate-blast-flash" />
          <div className="absolute inset-0 bg-gradient-radial animate-blast-ring" />
          <Radiation className="relative h-32 w-32 text-black animate-blast-icon" style={{ filter: "drop-shadow(0 0 40px rgba(251,146,60,0.9))" }} />
        </div>
      )}

      <div className={`max-w-6xl mx-auto px-4 py-6 space-y-6 transition-all duration-500 ${wipeCards ? "opacity-0 scale-95" : "opacity-100 scale-100"}`}>
        <div className="text-center py-6 space-y-2" data-testid="hero-section">
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight" data-testid="text-hero-headline">
            Hiring is Multi-Dimensional. Your Tools Should Be Too.
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto" data-testid="text-hero-subheadline">
            The first hiring engine that uses semantic triangulation to separate signal from noise.
          </p>
          <div className="flex items-center justify-center gap-4 pt-4 flex-wrap">
            <Button
              className="btn-gradient no-default-hover-elevate no-default-active-elevate"
              onClick={() => document.getElementById("resume-upload")?.click()}
              data-testid="button-hero-analyze"
            >
              <Upload className="h-4 w-4 mr-2" />
              Analyze Resume
            </Button>
            <Link href="/how-it-works" className="text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground transition-colors" data-testid="link-hero-whitepaper">
              Read the White Paper
            </Link>
          </div>
        </div>

        <Card data-testid="section-philosophy" className="glass-card border-border/50">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-foreground" data-testid="text-philosophy-title">Why Parallax?</h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Traditional hiring tools view candidates from a single, flat angle: Keywords. To a standard ATS, a "Keyword Stuffer" looks identical to a "Principal Engineer." They lack the ability to measure depth.
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  <strong className="text-foreground">The Solution: Triangulation.</strong> In astronomy, Parallax is the method used to measure the true distance of a star by viewing it from different angles. We applied this science to hiring. Our engine simultaneously measures Semantic Context, Career Velocity, and Skill Recency to calculate the true distance between a candidate's potential and your mission.
                </p>
                <p className="text-sm font-semibold text-foreground" data-testid="text-philosophy-tagline">
                  We measure the depth, not just the keywords.
                </p>
              </div>
              <div className="flex flex-col items-center gap-4 py-4">
                <div className="grid grid-cols-3 gap-4">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <div className="rounded-md bg-primary/10 p-3">
                      <Brain className="h-6 w-6 text-primary" />
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">Semantic Context</span>
                  </div>
                  <div className="flex flex-col items-center gap-2 text-center">
                    <div className="rounded-md bg-primary/10 p-3">
                      <TrendingUp className="h-6 w-6 text-primary" />
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">Career Velocity</span>
                  </div>
                  <div className="flex flex-col items-center gap-2 text-center">
                    <div className="rounded-md bg-primary/10 p-3">
                      <Timer className="h-6 w-6 text-primary" />
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">Skill Recency</span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground italic mt-2">Three angles. One true distance.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-border/50">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-4">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg text-foreground">Resume &amp; Skills Profile</CardTitle>
            </div>
            <div>
              <input
                type="file"
                id="resume-upload"
                accept=".pdf,.doc,.docx,.txt"
                className="hidden"
                onChange={handleFileUpload}
                data-testid="input-resume-upload"
              />
              <Button
                variant="outline"
                onClick={() => document.getElementById("resume-upload")?.click()}
                disabled={uploadMutation.isPending}
                data-testid="button-upload-resume"
              >
                {uploadMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Upload className="h-4 w-4 mr-2" />
                )}
                Upload Resume
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {profileLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : profile ? (
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-2">Skills</p>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.skills?.map((skill, i) => (
                      <Badge key={i} variant="secondary" data-testid={`badge-skill-${i}`}>{skill}</Badge>
                    ))}
                    {(!profile.skills || profile.skills.length === 0) && (
                      <span className="text-sm text-muted-foreground">No skills extracted yet</span>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-2">Roles</p>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.roles?.map((role, i) => (
                      <Badge key={i} variant="outline" data-testid={`badge-role-${i}`}>{role}</Badge>
                    ))}
                    {(!profile.roles || profile.roles.length === 0) && (
                      <span className="text-sm text-muted-foreground">No roles found</span>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-2">Experience</p>
                    <ul className="text-sm space-y-1 text-foreground">
                      {profile.experience?.map((exp, i) => (
                        <li key={i} data-testid={`text-experience-${i}`}>{exp}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-2">Domains</p>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.domains?.map((domain, i) => (
                        <Badge key={i} variant="secondary" data-testid={`badge-domain-${i}`}>{domain}</Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-2">Companies</p>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.companies?.map((company, i) => (
                        <Badge key={i} variant="outline" data-testid={`badge-company-${i}`}>{company}</Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="h-10 w-10 mx-auto mb-3 opacity-40" />
                <p className="text-sm">Upload your resume to get started. Your skills, experience, roles, and domains will be extracted automatically.</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-4">
            <div className="flex items-center gap-2">
              <Search className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg text-foreground">Job Search Criteria</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Enter boolean search queries below. Use AND, OR, NOT operators. Example: <code className="text-xs bg-muted px-1.5 py-0.5 rounded">"React" AND "Node.js" AND "Remote"</code>
            </p>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block text-foreground">Query 1</label>
                <Textarea
                  placeholder='e.g. "Senior Software Engineer" AND ("React" OR "Angular") AND "Remote"'
                  value={query1}
                  onChange={(e) => setQuery1(e.target.value)}
                  className="min-h-[80px] bg-background text-foreground"
                  data-testid="textarea-query1"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block text-foreground">Query 2</label>
                <Textarea
                  placeholder='e.g. "Full Stack Developer" AND "TypeScript" AND ("startup" OR "fintech")'
                  value={query2}
                  onChange={(e) => setQuery2(e.target.value)}
                  className="min-h-[80px] bg-background text-foreground"
                  data-testid="textarea-query2"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block text-foreground">Query 3</label>
                <Textarea
                  placeholder='e.g. "Product Manager" AND "B2B SaaS" NOT "entry level"'
                  value={query3}
                  onChange={(e) => setQuery3(e.target.value)}
                  className="min-h-[80px] bg-background text-foreground"
                  data-testid="textarea-query3"
                />
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <Button
                  onClick={() => searchMutation.mutate()}
                  disabled={searchMutation.isPending || (!query1 && !query2 && !query3)}
                  className="btn-gradient no-default-hover-elevate no-default-active-elevate"
                  data-testid="button-search"
                >
                  {searchMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Search className="h-4 w-4 mr-2" />
                  )}
                  Search &amp; Rank Jobs
                </Button>
                <span className="relative inline-flex items-center" data-testid="select-search-provider">
                  <label className="text-xs font-medium text-muted-foreground mr-1.5">Search Option</label>
                  <span className="relative inline-flex items-center">
                    <select
                      className="appearance-none bg-muted text-foreground text-sm rounded-md pl-3 pr-7 py-1.5 border border-border cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary"
                      value={searchProvider}
                      onChange={(e) => setSearchProvider(e.target.value as SearchProvider)}
                      data-testid="dropdown-search-provider"
                    >
                      <option value="adzuna">Adzuna</option>
                      <option value="jsearch">JSearch</option>
                      <option value="serpapi">SerpApi (Google Jobs)</option>
                    </select>
                    <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none text-muted-foreground" />
                  </span>
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card ref={resultsRef}>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-4">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg text-foreground">
                Top Matches (Last 3 Days)
                {latestJobs && latestJobs.length > 0 && (
                  <span className="text-sm font-normal text-muted-foreground ml-2">
                    {latestJobs.length} results
                  </span>
                )}
              </CardTitle>
            </div>
            {totalPages > 1 && (
              <div className="flex items-center gap-1 text-sm text-muted-foreground" data-testid="text-page-indicator">
                Page {currentPage} of {totalPages}
              </div>
            )}
          </CardHeader>
          <CardContent>
            {jobsLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : latestJobs && latestJobs.length > 0 ? (
              <div className="space-y-4">
                {paginatedJobs.map((job, index) => (
                  <div key={job.id} data-testid={`card-job-${job.id}`}>
                    {index > 0 && <Separator className="mb-4" />}
                    <div className="flex gap-4">
                      <div className="flex-shrink-0 flex flex-col items-center justify-start pt-1">
                        <div className={`w-14 h-14 rounded-full flex items-center justify-center text-sm font-bold border-2 ${
                          job.matchPercentage >= 80 ? "border-green-500 text-green-600 bg-green-50 dark:bg-green-950/30" :
                          job.matchPercentage >= 60 ? "border-yellow-500 text-yellow-600 bg-yellow-50 dark:bg-yellow-950/30" :
                          "border-red-400 text-red-500 bg-red-50 dark:bg-red-950/30"
                        }`}>
                          {job.matchPercentage}%
                        </div>
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                          <div>
                            <h3 className="font-semibold text-base text-foreground" data-testid={`text-job-title-${job.id}`}>{job.title}</h3>
                            <div className="flex items-center gap-3 text-sm text-muted-foreground mt-0.5 flex-wrap">
                              <span className="flex items-center gap-1"><Building2 className="h-3.5 w-3.5" />{job.company}</span>
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5" />
                                {selectedLocations[job.id] || job.location}
                              </span>
                              {job.alternateLocations && job.alternateLocations.length > 0 && (
                                <span className="relative inline-flex items-center" data-testid={`select-alt-locations-${job.id}`}>
                                  <select
                                    className="appearance-none bg-muted text-muted-foreground text-xs rounded-md pl-2 pr-6 py-1 border border-border cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary"
                                    value={selectedLocations[job.id] || job.location}
                                    onChange={(e) => setSelectedLocations(prev => ({ ...prev, [job.id]: e.target.value }))}
                                    data-testid={`dropdown-alt-locations-${job.id}`}
                                  >
                                    <option value={job.location}>{job.location}</option>
                                    {job.alternateLocations.map((loc, idx) => (
                                      <option key={idx} value={loc}>{loc}</option>
                                    ))}
                                  </select>
                                  <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 h-3 w-3 pointer-events-none text-muted-foreground" />
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1.5 flex-wrap">
                              {formatSalary(job) && (
                                <span className="flex items-center gap-1 text-green-600 dark:text-green-400 font-medium" data-testid={`text-salary-${job.id}`}>
                                  <DollarSign className="h-3 w-3" />
                                  {formatSalary(job)}
                                </span>
                              )}
                              {job.postedAt && (
                                <span className="flex items-center gap-1" data-testid={`text-posted-date-${job.id}`}>
                                  <Calendar className="h-3 w-3" />
                                  {formatPostingDate(job.postedAt)}
                                </span>
                              )}
                              {job.postedAt && formatPostingTime(job.postedAt) && (
                                <span className="flex items-center gap-1" data-testid={`text-posted-time-${job.id}`}>
                                  <Clock className="h-3 w-3" />
                                  {formatPostingTime(job.postedAt)}
                                </span>
                              )}
                            </div>
                          </div>
                          <a href={job.url} target="_blank" rel="noopener noreferrer">
                            <Button variant="outline" size="sm" data-testid={`link-view-job-${job.id}`}>
                              <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                              View Job
                            </Button>
                          </a>
                        </div>
                        <div className="bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900/50 rounded-md p-3">
                          <div className="flex items-center gap-1.5 mb-1">
                            <Star className="h-3.5 w-3.5 text-green-600" />
                            <span className="text-xs font-semibold text-green-700 dark:text-green-400">Why it matches</span>
                          </div>
                          <p className="text-sm text-green-800 dark:text-green-300" data-testid={`text-match-reason-${job.id}`}>{job.matchReason}</p>
                        </div>
                        <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 rounded-md p-3">
                          <div className="flex items-center gap-1.5 mb-1">
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                            <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">Gap</span>
                          </div>
                          <p className="text-sm text-amber-800 dark:text-amber-300" data-testid={`text-gap-${job.id}`}>{job.gap}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 pt-4 border-t border-border">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => goToPage(currentPage - 1)}
                      disabled={currentPage === 1}
                      data-testid="button-page-prev"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <Button
                        key={page}
                        variant={page === currentPage ? "default" : "outline"}
                        size="icon"
                        onClick={() => goToPage(page)}
                        data-testid={`button-page-${page}`}
                      >
                        {page}
                      </Button>
                    ))}
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => goToPage(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      data-testid="button-page-next"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Target className="h-10 w-10 mx-auto mb-3 opacity-40" />
                <p className="text-sm">No job matches yet. Upload your resume and enter search criteria to get started.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
