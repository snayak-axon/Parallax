import { useState } from "react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Download, Users, Cpu } from "lucide-react";

function HiringTeamContent() {
  return (
    <div className="prose-content space-y-8" data-testid="content-hiring-team">
      <div className="space-y-1">
        <h2 className="text-2xl font-bold text-foreground" data-testid="text-hiring-title">Understanding Parallax: How We Match Candidates</h2>
        <p className="text-sm text-muted-foreground">Audience: Recruiters, Hiring Managers, HR Generalists</p>
        <p className="text-sm text-muted-foreground" data-testid="text-hiring-meta">Author: Sribatsa Nayak | Date: February 2026 | Version 1.0</p>
      </div>

      <Separator />

      <section className="space-y-3" data-testid="section-problem">
        <h3 className="text-lg font-semibold text-foreground">1. The Problem with Standard Matching</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Most hiring tools read resumes like a robot using "Control+F." They count keywords.
        </p>
        <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-5">
          <li>If a candidate writes "Java" 50 times in white text at the bottom of the page, they rank #1.</li>
          <li>If a Senior Architect writes it once, they might rank #10.</li>
          <li>If a "Staff Engineer" applies for a "Manager" role, the system thinks they are too junior.</li>
        </ul>
      </section>

      <section className="space-y-3" data-testid="section-solution">
        <h3 className="text-lg font-semibold text-foreground">2. The Parallax Solution</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Parallax is designed to read resumes like a human recruiter. We don't just check if a word is present; we check where it is, how long it was used, and in what context.
        </p>
      </section>

      <section className="space-y-5" data-testid="section-scoring">
        <h3 className="text-lg font-semibold text-foreground">3. How We Score Fairness & Accuracy</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Our "Match Score" is built on three pillars of fairness:
        </p>

        <Card>
          <CardContent className="pt-5 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary">Pillar A</Badge>
              <h4 className="font-semibold text-foreground">The "Unified Ladder" (Seniority Fairness)</h4>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              In many systems, managers are ranked higher than engineers. We fixed that. Parallax recognizes that high-level technical work is equal to management work.
            </p>
            <ul className="space-y-1.5 text-sm text-muted-foreground list-disc pl-5">
              <li>A <strong className="text-foreground">Staff Engineer</strong> is treated as equal to a <strong className="text-foreground">Manager</strong> (Level 5).</li>
              <li>A <strong className="text-foreground">Principal Engineer</strong> is treated as equal to a <strong className="text-foreground">Senior Manager</strong> (Level 6).</li>
            </ul>
            <p className="text-sm text-primary/80 italic">Benefit: You see the best talent, whether they manage code or manage people.</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary">Pillar B</Badge>
              <h4 className="font-semibold text-foreground">The "Recent Role" Priority (Career Focus)</h4>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Skills fade over time. Parallax values what a candidate is doing now more than what they did 5 jobs ago.
            </p>
            <ul className="space-y-1.5 text-sm text-muted-foreground list-disc pl-5">
              <li><strong className="text-foreground">Most Recent Job:</strong> Gets 100% Weight.</li>
              <li><strong className="text-foreground">Previous Jobs:</strong> The "value" of the match decreases slightly for every job further back in their history.</li>
            </ul>
            <p className="text-sm text-primary/80 italic">Benefit: You get candidates who are currently active in the field, not those who have pivoted away from the skills you need.</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary">Pillar C</Badge>
              <h4 className="font-semibold text-foreground">The "Synonym" Engine (Vocabulary Fairness)</h4>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              A candidate shouldn't be rejected just because they use a different word than your job description.
            </p>
            <ul className="space-y-1.5 text-sm text-muted-foreground list-disc pl-5">
              <li>If you ask for "CRM," Parallax automatically looks for <strong className="text-foreground">Salesforce, HubSpot, and Zoho</strong>.</li>
              <li>If you ask for "Coding," we also look for <strong className="text-foreground">Software Engineering and Development</strong>.</li>
            </ul>
            <p className="text-sm text-primary/80 italic">Benefit: You don't miss out on great people due to semantics.</p>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4" data-testid="section-reading-score">
        <h3 className="text-lg font-semibold text-foreground">4. Reading the Score</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          When you see a Parallax Score, here is what it means:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Card>
            <CardContent className="pt-5 space-y-2 text-center">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">85%+</div>
              <p className="text-sm font-medium text-foreground">High Score</p>
              <p className="text-xs text-muted-foreground">Strong skill match + Recent experience + Perfect seniority alignment.</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 space-y-2 text-center">
              <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">60-80%</div>
              <p className="text-sm font-medium text-foreground">Mid Score</p>
              <p className="text-xs text-muted-foreground">Good skills, but perhaps the experience is slightly dated or the seniority is one level off.</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 space-y-2 text-center">
              <div className="text-2xl font-bold text-red-500 dark:text-red-400">&lt;50%</div>
              <p className="text-sm font-medium text-foreground">Low Score</p>
              <p className="text-xs text-muted-foreground">Missing critical "Must-Have" requirements.</p>
            </CardContent>
          </Card>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed italic">
          Parallax helps you hire for competence, not just keywords.
        </p>
      </section>
    </div>
  );
}

function EngineeringSpecsContent() {
  return (
    <div className="prose-content space-y-8" data-testid="content-engineering-specs">
      <div className="space-y-1">
        <h2 className="text-2xl font-bold text-foreground" data-testid="text-engineering-title">Parallax: A Hybrid Deterministic-Probabilistic Engine for High-Fidelity Candidate Matching</h2>
        <p className="text-sm text-muted-foreground">Author: Sribatsa Nayak | Date: February 2026 | Version: 1.0</p>
      </div>

      <Separator />

      <section className="space-y-3" data-testid="section-executive-summary">
        <h3 className="text-lg font-semibold text-foreground">1. Executive Summary</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Parallax is a resume parsing and candidate matching engine designed to address the "False Positive" and "False Negative" rates inherent in traditional Applicant Tracking Systems (ATS).
        </p>
        <p className="text-sm text-muted-foreground leading-relaxed">
          While legacy systems rely heavily on Boolean keyword counting (deterministic) and modern "AI" wrappers rely heavily on Vector Embeddings (probabilistic), Parallax utilizes a <strong className="text-foreground">Hybrid Composite Scoring Model</strong>. This architecture combines 8 distinct weighted vectors—including semantic expansion, position-based decay, and a unified seniority ladder—to generate a high-fidelity "Fit Score."
        </p>
      </section>

      <section className="space-y-5" data-testid="section-core-architecture">
        <h3 className="text-lg font-semibold text-foreground">2. Core Logic Architecture</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          The scoring engine processes candidate profiles against job descriptions (JDs) using a pre-computed weighted sum. The formula minimizes computational overhead while maximizing semantic accuracy.
        </p>

        <h4 className="text-base font-semibold text-foreground">The 8-Factor Weighted Algorithm</h4>

        <Card>
          <CardContent className="pt-5 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary">Factor 1</Badge>
              <h5 className="font-semibold text-foreground">Semantic Vector Similarity (20% Weight)</h5>
            </div>
            <ul className="space-y-1.5 text-sm text-muted-foreground list-none pl-0">
              <li><strong className="text-foreground">Methodology:</strong> TF-IDF (Term Frequency-Inverse Document Frequency) + Cosine Similarity.</li>
              <li><strong className="text-foreground">Function:</strong> Converts the full text of the resume and JD into vector space. It calculates the cosine angle between them to determine topical alignment.</li>
              <li><strong className="text-foreground">Result:</strong> Captures the "vibe" and overall domain relevance even if specific keywords are missing.</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary">Factor 2</Badge>
              <h5 className="font-semibold text-foreground">Skill Matching with Synonym Expansion (25% Weight)</h5>
            </div>
            <ul className="space-y-1.5 text-sm text-muted-foreground list-none pl-0">
              <li><strong className="text-foreground">Methodology:</strong> Deterministic matching with Semantic Expansion (WordNet).</li>
              <li><strong className="text-foreground">Expansion:</strong> Input skills are expanded (e.g., "React" &rarr; "ReactJS", "Frontend").</li>
              <li><strong className="text-foreground">Contextual Weighting:</strong> Skills found in Titles/Headers receive a 1.0x multiplier. Skills found in Body Text receive a 0.5x multiplier.</li>
              <li><strong className="text-foreground">Partial Matching:</strong> Multi-word skills (e.g., "Lead-to-Cash Optimization") require a 60% token match to trigger a hit.</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary">Factor 3</Badge>
              <h5 className="font-semibold text-foreground">"Must-Have" Hard Gating (20% Weight)</h5>
            </div>
            <ul className="space-y-1.5 text-sm text-muted-foreground list-none pl-0">
              <li><strong className="text-foreground">Methodology:</strong> Regex Pattern Matching.</li>
              <li><strong className="text-foreground">Function:</strong> The engine parses JDs for specific patterns ("Must have," "Required," "Essential") to isolate non-negotiable constraints.</li>
              <li><strong className="text-foreground">Impact:</strong> This acts as a quality gate. A candidate with high general similarity but missing "Must-Haves" sees their score mathematically suppressed.</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary">Factor 4</Badge>
              <h5 className="font-semibold text-foreground">Role Title Alignment (12% Weight)</h5>
            </div>
            <ul className="space-y-1.5 text-sm text-muted-foreground list-none pl-0">
              <li><strong className="text-foreground">Methodology:</strong> Token overlap + Bonus Logic.</li>
              <li><strong className="text-foreground">Function:</strong> Breaks down candidate roles into tokens (4+ chars).</li>
              <li><strong className="text-foreground">Bonus:</strong> If a candidate has held the exact target job title, a 0.3 bonus (capped at 1.0) is applied to this vector.</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary">Factor 5</Badge>
              <h5 className="font-semibold text-foreground">Domain Expertise (8% Weight)</h5>
            </div>
            <ul className="space-y-1.5 text-sm text-muted-foreground list-none pl-0">
              <li><strong className="text-foreground">Methodology:</strong> Dictionary Matching.</li>
              <li><strong className="text-foreground">Function:</strong> Validates industry fit (e.g., "SaaS," "FinTech," "Healthcare"). This prevents false positives where a "Project Manager" in Construction is matched to a "Project Manager" in Software.</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary">Factor 6</Badge>
              <h5 className="font-semibold text-foreground">Unified Seniority Ladder (5% Weight)</h5>
            </div>
            <ul className="space-y-1.5 text-sm text-muted-foreground list-none pl-0">
              <li><strong className="text-foreground">Methodology:</strong> Regex Classification & Distance Penalty.</li>
              <li><strong className="text-foreground">Innovation:</strong> Parallax employs a Unified IC/Management Track to ensure technical experts (Staff/Principal) are not penalized against Management titles.</li>
            </ul>
            <div className="overflow-x-auto mt-3">
              <table className="w-full text-sm border-collapse" data-testid="table-seniority">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 pr-4 font-medium text-foreground">Level</th>
                    <th className="text-left py-2 font-medium text-foreground">Title(s)</th>
                  </tr>
                </thead>
                <tbody className="text-muted-foreground">
                  <tr className="border-b border-border"><td className="py-1.5 pr-4">L1</td><td className="py-1.5">Intern</td></tr>
                  <tr className="border-b border-border"><td className="py-1.5 pr-4">L2</td><td className="py-1.5">Junior</td></tr>
                  <tr className="border-b border-border"><td className="py-1.5 pr-4">L3</td><td className="py-1.5">Mid-Level</td></tr>
                  <tr className="border-b border-border"><td className="py-1.5 pr-4">L4</td><td className="py-1.5">Senior</td></tr>
                  <tr className="border-b border-border"><td className="py-1.5 pr-4 font-medium text-foreground">L5</td><td className="py-1.5 font-medium text-foreground">Manager / Staff</td></tr>
                  <tr className="border-b border-border"><td className="py-1.5 pr-4 font-medium text-foreground">L6</td><td className="py-1.5 font-medium text-foreground">Principal / Senior Manager</td></tr>
                  <tr className="border-b border-border"><td className="py-1.5 pr-4">L7</td><td className="py-1.5">Director</td></tr>
                  <tr><td className="py-1.5 pr-4">L8</td><td className="py-1.5">Executive</td></tr>
                </tbody>
              </table>
            </div>
            <div className="mt-3 space-y-1 text-sm text-muted-foreground">
              <p><strong className="text-foreground">Scoring:</strong></p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Exact Level Match: <strong className="text-foreground">1.0</strong></li>
                <li>+/- 1 Level: <strong className="text-foreground">0.7</strong></li>
                <li>+/- 2 Levels: <strong className="text-foreground">0.3</strong></li>
                <li>&gt;2 Levels: <strong className="text-foreground">0.0</strong></li>
              </ul>
              <p className="italic text-xs">Heuristic: The engine prioritizes "Senior Manager" detection before "Manager" to prevent classification errors.</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary">Factor 7</Badge>
              <h5 className="font-semibold text-foreground">Recency Weighting (5% Weight)</h5>
            </div>
            <ul className="space-y-1.5 text-sm text-muted-foreground list-none pl-0">
              <li><strong className="text-foreground">Methodology:</strong> Sequential Position Decay.</li>
              <li><strong className="text-foreground">Function:</strong> Experience entries are analyzed in reverse chronological order.</li>
              <li><strong className="text-foreground">Most Recent Role:</strong> 1.0x Weight</li>
              <li><strong className="text-foreground">Subsequent Roles:</strong> Weight decreases by 0.15 per position (e.g., 2nd role = 0.85, 3rd role = 0.70).</li>
              <li><strong className="text-foreground">Impact:</strong> This prioritizes candidates whose current or immediate past work aligns with the target job, filtering out those who have not used a skill in several career pivots.</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary">Factor 8</Badge>
              <h5 className="font-semibold text-foreground">Company/Boomerang Bonus (5% Weight)</h5>
            </div>
            <ul className="space-y-1.5 text-sm text-muted-foreground list-none pl-0">
              <li><strong className="text-foreground">Function:</strong> Detects if the candidate has previously worked at the target company (Alumni detection), awarding a full bonus for "Boomerang" potential.</li>
            </ul>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4" data-testid="section-heuristics">
        <h3 className="text-lg font-semibold text-foreground">3. Heuristics & Safety Rails</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          To prevent algorithmic hallucination, the system enforces Score Floors:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Card>
            <CardContent className="pt-5 space-y-1 text-center">
              <div className="text-lg font-bold text-foreground">5+ Skills</div>
              <p className="text-sm text-muted-foreground">Floor = <strong className="text-foreground">70%</strong></p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 space-y-1 text-center">
              <div className="text-lg font-bold text-foreground">4 Skills</div>
              <p className="text-sm text-muted-foreground">Floor = <strong className="text-foreground">60%</strong></p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 space-y-1 text-center">
              <div className="text-lg font-bold text-foreground">&lt;2 Skills</div>
              <p className="text-sm text-muted-foreground">Capped at <strong className="text-foreground">50%</strong></p>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="space-y-3" data-testid="section-conclusion">
        <h3 className="text-lg font-semibold text-foreground">5. Conclusion</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Parallax represents a shift from "Keyword Counting" to "Competency Modeling." By architecting a system that understands synonyms (Step 2), respects time (Step 7), and recognizes career ladders (Step 6), we provide a match score that reflects true employability, not just resume optimization.
        </p>
      </section>
    </div>
  );
}

export default function HowItWorks() {
  const [activeTab, setActiveTab] = useState("hiring");

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <Link href="/">
              <Button variant="ghost" size="icon" data-testid="button-back-home">
                <ArrowLeft />
              </Button>
            </Link>
            <h1 className="text-xl font-bold">How It Works</h1>
          </div>
          <a
            href={activeTab === "hiring" ? "/docs/How_Parallax_Works.docx" : "/docs/Parallax_Technical_Whitepaper.docx"}
            download={activeTab === "hiring" ? "How_Parallax_Works.docx" : "Parallax_Technical_Whitepaper.docx"}
          >
            <Button variant="outline" data-testid="button-download-doc">
              <Download className="h-4 w-4 mr-2" />
              Download Doc
            </Button>
          </a>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="w-full grid grid-cols-2" data-testid="tabs-how-it-works">
            <TabsTrigger value="hiring" data-testid="tab-hiring-team">
              <Users className="h-4 w-4 mr-2" />
              Hiring Team
            </TabsTrigger>
            <TabsTrigger value="engineering" data-testid="tab-engineering-specs">
              <Cpu className="h-4 w-4 mr-2" />
              Engineering Specs
            </TabsTrigger>
          </TabsList>

          <TabsContent value="hiring" className="mt-6">
            <HiringTeamContent />
          </TabsContent>

          <TabsContent value="engineering" className="mt-6">
            <EngineeringSpecsContent />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
