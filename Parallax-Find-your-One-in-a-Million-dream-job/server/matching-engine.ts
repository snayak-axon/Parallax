import natural from "natural";

const TfIdf = natural.TfIdf;
const stemmer = natural.PorterStemmer;
const tokenizer = new natural.WordTokenizer();

type ProfileData = {
  skills?: string[] | null;
  roles?: string[] | null;
  domains?: string[] | null;
  experience?: string[] | null;
  companies?: string[] | null;
  content?: string | null;
} | null;

interface JobInput {
  title: string;
  company: string;
  description: string;
}

interface MatchResult {
  matchPercentage: number;
  matchReason: string;
  gap: string;
}

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "from", "that", "this", "have", "will", "are",
  "was", "been", "being", "not", "but", "can", "all", "has", "had", "its",
  "you", "your", "our", "who", "may", "also", "use", "how", "new", "one",
  "two", "per", "via", "etc", "such", "able", "about", "above", "after",
  "again", "against", "any", "because", "before", "between", "both", "could",
  "did", "does", "doing", "down", "during", "each", "few", "get", "got",
  "here", "into", "just", "more", "most", "must", "need", "only", "other",
  "out", "over", "own", "same", "should", "some", "than", "them", "then",
  "there", "these", "they", "those", "through", "too", "under", "until",
  "very", "what", "when", "where", "which", "while", "would", "including",
  "within", "without", "across", "among", "every", "well", "make", "like",
  "work", "working", "works", "team", "teams", "role", "experience",
  "looking", "join", "company", "position", "opportunity", "responsibilities",
  "requirements", "qualifications", "benefits", "apply", "candidate",
]);

const SYNONYM_MAP: Record<string, string[]> = {
  "crm": ["salesforce", "hubspot", "customer relationship management", "dynamics"],
  "salesforce": ["sfdc", "crm", "force.com", "sf"],
  "cpq": ["configure price quote", "pricing", "quoting"],
  "erp": ["enterprise resource planning", "netsuite", "sap", "oracle"],
  "netsuite": ["erp", "oracle netsuite"],
  "aws": ["amazon web services", "cloud", "ec2", "s3", "lambda"],
  "gcp": ["google cloud", "google cloud platform"],
  "azure": ["microsoft azure", "microsoft cloud"],
  "cloud": ["aws", "azure", "gcp", "cloud computing"],
  "javascript": ["js", "ecmascript", "node.js", "nodejs"],
  "typescript": ["ts"],
  "python": ["py"],
  "react": ["reactjs", "react.js"],
  "angular": ["angularjs", "angular.js"],
  "vue": ["vuejs", "vue.js"],
  "node": ["nodejs", "node.js"],
  "sql": ["mysql", "postgresql", "postgres", "database", "rdbms"],
  "nosql": ["mongodb", "dynamodb", "cassandra", "couchdb"],
  "devops": ["ci/cd", "continuous integration", "continuous deployment", "jenkins", "gitlab"],
  "agile": ["scrum", "kanban", "sprint", "jira"],
  "machine learning": ["ml", "deep learning", "ai", "artificial intelligence"],
  "data science": ["data analysis", "analytics", "data engineering"],
  "api": ["rest", "restful", "graphql", "microservices", "middleware"],
  "automation": ["rpa", "robotic process automation", "workflow automation"],
  "leadership": ["management", "team lead", "supervisor", "director"],
  "project management": ["pmp", "program management", "portfolio management"],
  "software engineer": ["software developer", "programmer", "coder", "swe"],
  "developer": ["engineer", "programmer", "coder"],
  "manager": ["lead", "supervisor", "head"],
  "director": ["head of", "vp", "vice president"],
  "architect": ["principal engineer", "staff engineer"],
  "consultant": ["advisor", "specialist"],
  "analyst": ["associate", "coordinator"],
  "revenue operations": ["revops", "rev ops"],
  "gtm": ["go to market", "go-to-market"],
  "l2c": ["lead to cash", "lead-to-cash", "order to cash"],
  "bi": ["business intelligence", "tableau", "power bi", "looker"],
  "etl": ["data pipeline", "data integration", "informatica"],
  "marketo": ["marketing automation", "pardot", "eloqua"],
  "hub and spoke": ["hub-and-spoke", "integration architecture"],
  "m&a": ["mergers and acquisitions", "merger", "acquisition"],
  "governance": ["compliance", "policy", "standards"],
  "change management": ["organizational change", "transformation"],
};

const SENIORITY_LEVELS: Record<string, number> = {
  "intern": 1,
  "junior": 2,
  "mid": 3,
  "senior": 4,
  "manager": 5,
  "staff": 5,
  "principal": 6,
  "senior manager": 6,
  "director": 7,
  "executive": 8,
};

function cleanAndTokenize(text: string): string[] {
  const lower = text.toLowerCase();
  const tokens = tokenizer.tokenize(lower) || [];
  return tokens.filter(t => t.length > 1 && !STOP_WORDS.has(t));
}

function stemTokens(tokens: string[]): string[] {
  return tokens.map(t => stemmer.stem(t));
}

function extractSeniorityLevel(text: string): string | null {
  const lower = text.toLowerCase();
  if (/\b(vp|vice president|svp|evp|chief|cto|cfo|coo|cio)\b/.test(lower)) return "executive";
  if (/\b(director|head of)\b/.test(lower)) return "director";
  if (/\b(principal|distinguished|senior\s+manager)\b/.test(lower)) return "principal";
  if (/\b(manager|mgr|staff)\b/.test(lower)) return "manager";
  if (/\b(senior|sr\.?|lead)\b/.test(lower)) return "senior";
  if (/\b(mid[\s-]?level|intermediate)\b/.test(lower)) return "mid";
  if (/\b(junior|jr\.?|entry[\s-]?level|associate|intern)\b/.test(lower)) return "junior";
  return null;
}

function wordBoundaryMatch(text: string, term: string): boolean {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(?:^|[\\s,;:.()/\\-&])${escaped}(?:[\\s,;:.()/\\-&]|$)`, "i");
  return re.test(text);
}

function expandWithSynonyms(term: string): string[] {
  const lower = term.toLowerCase();
  const expanded = new Set<string>([lower]);
  for (const [key, synonyms] of Object.entries(SYNONYM_MAP)) {
    if (lower.includes(key) || key.includes(lower)) {
      synonyms.forEach(s => expanded.add(s));
    }
    for (const syn of synonyms) {
      if (lower.includes(syn) || syn.includes(lower)) {
        expanded.add(key);
        synonyms.forEach(s => expanded.add(s));
      }
    }
  }
  return Array.from(expanded);
}

const LOCATION_WORDS = new Set([
  "remote", "hybrid", "onsite", "houston", "dallas", "austin", "seattle",
  "francisco", "angeles", "chicago", "york", "boston", "denver", "atlanta",
  "miami", "portland", "phoenix", "detroit", "minneapolis", "charlotte",
  "nashville", "raleigh", "tampa", "ohio", "texas", "california", "florida",
  "virginia", "maryland", "georgia", "illinois", "colorado", "washington",
  "overview", "description", "responsibilities", "about",
]);

function extractMustHaveSkills(jobText: string): string[] {
  const mustHavePatterns = [
    /(?:must[\s-]have|required|essential|mandatory|minimum|necessary)[\s:]+([^.;\n]{10,120})/gi,
    /(?:requirements?|qualifications?)[\s:]+([^.;\n]{10,120})/gi,
    /(?:proficiency|expertise|knowledge|familiarity)\s+(?:in|with)\s+([^.;\n]{5,80})/gi,
  ];

  const mustHaves: string[] = [];
  for (const pattern of mustHavePatterns) {
    let match;
    while ((match = pattern.exec(jobText)) !== null) {
      const clause = match[1].trim();
      const terms = clause.split(/[,;]/)
        .map(t => t.trim())
        .filter(t => t.length > 2 && t.length < 60)
        .filter(t => !LOCATION_WORDS.has(t.toLowerCase()));
      mustHaves.push(...terms);
    }
  }

  if (mustHaves.length === 0) {
    return [];
  }

  return [...new Set(mustHaves.map(s => s.toLowerCase()))].slice(0, 15);
}

function computeCosineSimilarity(profileText: string, jobText: string): number {
  const tfidf = new TfIdf();
  tfidf.addDocument(profileText);
  tfidf.addDocument(jobText);

  const allTerms = new Set<string>();
  tfidf.listTerms(0).forEach(item => allTerms.add(item.term));
  tfidf.listTerms(1).forEach(item => allTerms.add(item.term));

  if (allTerms.size === 0) return 0;

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (const term of allTerms) {
    const a = tfidf.tfidf(term, 0);
    const b = tfidf.tfidf(term, 1);
    dotProduct += a * b;
    normA += a * a;
    normB += b * b;
  }

  const magnitude = Math.sqrt(normA) * Math.sqrt(normB);
  return magnitude > 0 ? dotProduct / magnitude : 0;
}

interface PrecomputedProfile {
  profileDoc: string;
  skills: string[];
  roles: string[];
  domains: string[];
  companies: string[];
  experience: string[];
  skillSynonyms: Map<string, string[]>;
  profileSeniority: string | null;
  hasProfile: boolean;
}

function precomputeProfile(profile: ProfileData): PrecomputedProfile {
  if (!profile) {
    return {
      profileDoc: "",
      skills: [],
      roles: [],
      domains: [],
      companies: [],
      experience: [],
      skillSynonyms: new Map(),
      profileSeniority: null,
      hasProfile: false,
    };
  }

  const skills = (profile.skills || []).filter(Boolean);
  const roles = (profile.roles || []).filter(Boolean);
  const domains = (profile.domains || []).filter(Boolean);
  const companies = (profile.companies || []).filter(Boolean);
  const experience = (profile.experience || []).filter(Boolean);

  const profileParts = [
    profile.content || "",
    ...skills.map(s => `${s} ${s} ${s}`),
    ...roles.map(r => `${r} ${r}`),
    ...domains,
    ...experience,
  ];
  const profileDoc = profileParts.join(" ").toLowerCase();

  const skillSynonyms = new Map<string, string[]>();
  for (const skill of skills) {
    skillSynonyms.set(skill, expandWithSynonyms(skill));
  }

  const profileSeniority = extractSeniorityLevel(
    roles.join(" ") + " " + experience.join(" ")
  );

  return { profileDoc, skills, roles, domains, companies, experience, skillSynonyms, profileSeniority, hasProfile: true };
}

function scoreJob(
  job: JobInput,
  precomputed: PrecomputedProfile
): MatchResult {
  if (!precomputed.hasProfile) {
    return {
      matchPercentage: 50,
      matchReason: "Matched based on your search keywords. Upload a resume for better matching.",
      gap: "Unable to assess gaps without a resume profile.",
    };
  }

  const jobTitle = job.title.toLowerCase();
  const jobDesc = job.description.toLowerCase();
  const jobText = `${jobTitle} ${job.company.toLowerCase()} ${jobDesc}`;
  const jobTitleAndFirstPart = `${jobTitle} ${jobDesc.slice(0, 150)}`;

  const scores = {
    cosineSimilarity: 0,
    skillMatch: 0,
    mustHaveCoverage: 0,
    seniorityAlignment: 0,
    roleMatch: 0,
    domainMatch: 0,
    recencyBonus: 0,
    companyBonus: 0,
  };

  scores.cosineSimilarity = computeCosineSimilarity(precomputed.profileDoc, jobText);

  const matchedSkills: string[] = [];
  const unmatchedSkills: string[] = [];
  const matchedSkillsInTitle: string[] = [];

  for (const skill of precomputed.skills) {
    const synonyms = precomputed.skillSynonyms.get(skill) || [skill.toLowerCase()];
    let matched = false;
    let matchedInTitle = false;

    for (const syn of synonyms) {
      if (wordBoundaryMatch(jobText, syn)) {
        matched = true;
        if (wordBoundaryMatch(jobTitleAndFirstPart, syn)) {
          matchedInTitle = true;
        }
        break;
      }
      const synWords = syn.split(/[\s&/,()]+/).filter(w => w.length > 2 && !STOP_WORDS.has(w));
      if (synWords.length >= 2) {
        const matchCount = synWords.filter(w => wordBoundaryMatch(jobText, w)).length;
        if (matchCount >= Math.ceil(synWords.length * 0.6)) {
          matched = true;
          const titleMatchCount = synWords.filter(w => wordBoundaryMatch(jobTitleAndFirstPart, w)).length;
          if (titleMatchCount >= Math.ceil(synWords.length * 0.5)) matchedInTitle = true;
          break;
        }
      }
    }

    if (matched) {
      matchedSkills.push(skill);
      if (matchedInTitle) matchedSkillsInTitle.push(skill);
    } else {
      unmatchedSkills.push(skill);
    }
  }

  const totalSkills = precomputed.skills.length;
  if (totalSkills > 0) {
    const titleWeight = 1.0;
    const bodyWeight = 0.5;
    let weightedMatchCount = 0;
    for (const skill of matchedSkills) {
      weightedMatchCount += matchedSkillsInTitle.includes(skill) ? titleWeight : bodyWeight;
    }
    scores.skillMatch = Math.min(1, weightedMatchCount / totalSkills);
  }

  const mustHaves = extractMustHaveSkills(`${job.title} ${job.description}`);
  if (mustHaves.length > 0) {
    let foundCount = 0;
    for (const mh of mustHaves) {
      const mhLower = mh.toLowerCase();
      let found = false;
      if (wordBoundaryMatch(precomputed.profileDoc, mhLower)) {
        found = true;
      } else {
        for (const skill of precomputed.skills) {
          const synonyms = precomputed.skillSynonyms.get(skill) || [];
          if (synonyms.some(syn => mhLower.includes(syn) || syn.includes(mhLower))) {
            found = true;
            break;
          }
        }
      }
      if (found) foundCount++;
    }
    scores.mustHaveCoverage = foundCount / mustHaves.length;
  } else {
    scores.mustHaveCoverage = scores.skillMatch;
  }

  const matchedRoles: string[] = [];
  let titleRoleMatch = false;

  for (const role of precomputed.roles) {
    const roleWords = role.toLowerCase().split(/[\s–\-,]+/).filter(w => w.length > 3 && !STOP_WORDS.has(w));
    if (roleWords.length === 0) continue;

    const titleMatchCount = roleWords.filter(w => wordBoundaryMatch(jobTitle, w)).length;
    const fullMatchCount = roleWords.filter(w => wordBoundaryMatch(jobText, w)).length;

    if (titleMatchCount >= Math.ceil(roleWords.length * 0.5)) {
      matchedRoles.push(role);
      titleRoleMatch = true;
    } else if (fullMatchCount >= Math.ceil(roleWords.length * 0.5)) {
      matchedRoles.push(role);
    }
  }

  if (precomputed.roles.length > 0) {
    scores.roleMatch = matchedRoles.length / precomputed.roles.length;
    if (titleRoleMatch) scores.roleMatch = Math.min(1, scores.roleMatch + 0.3);
  }

  const matchedDomains: string[] = [];
  for (const domain of precomputed.domains) {
    const domainTerms = expandWithSynonyms(domain);
    let matched = false;
    for (const term of domainTerms) {
      if (wordBoundaryMatch(jobText, term)) {
        matched = true;
        break;
      }
      const words = term.split(/[\s/&,]+/).filter(w => w.length > 2 && !STOP_WORDS.has(w));
      if (words.length >= 2) {
        const matchCount = words.filter(w => wordBoundaryMatch(jobText, w)).length;
        if (matchCount >= Math.ceil(words.length * 0.5)) {
          matched = true;
          break;
        }
      }
    }
    if (matched) matchedDomains.push(domain);
  }

  if (precomputed.domains.length > 0) {
    scores.domainMatch = matchedDomains.length / precomputed.domains.length;
  }

  const jobSeniority = extractSeniorityLevel(job.title);
  if (precomputed.profileSeniority && jobSeniority) {
    const profileLevel = SENIORITY_LEVELS[precomputed.profileSeniority] || 3;
    const jobLevel = SENIORITY_LEVELS[jobSeniority] || 3;
    const diff = Math.abs(profileLevel - jobLevel);
    if (diff === 0) scores.seniorityAlignment = 1.0;
    else if (diff === 1) scores.seniorityAlignment = 0.7;
    else if (diff === 2) scores.seniorityAlignment = 0.3;
    else scores.seniorityAlignment = 0;
  } else {
    scores.seniorityAlignment = 0.5;
  }

  const matchedCompanies: string[] = [];
  for (const company of precomputed.companies) {
    if (wordBoundaryMatch(job.company, company)) {
      matchedCompanies.push(company);
    }
  }
  scores.companyBonus = matchedCompanies.length > 0 ? 1.0 : 0;

  for (let i = 0; i < precomputed.experience.length; i++) {
    const exp = precomputed.experience[i].toLowerCase();
    const recencyMultiplier = 1.0 - (i * 0.15);
    const expWords = exp.split(/[\s,;:.()/\-&]+/).filter(w => w.length > 3 && !STOP_WORDS.has(w));
    for (const word of expWords) {
      if (wordBoundaryMatch(jobText, word)) {
        scores.recencyBonus = Math.max(scores.recencyBonus, Math.max(0.2, recencyMultiplier));
        break;
      }
    }
  }

  const weights = {
    cosineSimilarity: 0.20,
    skillMatch: 0.25,
    mustHaveCoverage: 0.20,
    roleMatch: 0.12,
    domainMatch: 0.08,
    seniorityAlignment: 0.05,
    recencyBonus: 0.05,
    companyBonus: 0.05,
  };

  let rawScore =
    scores.cosineSimilarity * weights.cosineSimilarity +
    scores.skillMatch * weights.skillMatch +
    scores.mustHaveCoverage * weights.mustHaveCoverage +
    scores.roleMatch * weights.roleMatch +
    scores.domainMatch * weights.domainMatch +
    scores.seniorityAlignment * weights.seniorityAlignment +
    scores.recencyBonus * weights.recencyBonus +
    scores.companyBonus * weights.companyBonus;

  let matchPercentage = Math.round(rawScore * 100);

  if (matchedSkills.length >= 5) matchPercentage = Math.max(matchPercentage, 70);
  else if (matchedSkills.length >= 4) matchPercentage = Math.max(matchPercentage, 60);
  else if (matchedSkills.length >= 3 && matchedRoles.length >= 1) matchPercentage = Math.max(matchPercentage, 55);
  else if (matchedSkills.length >= 2 && titleRoleMatch) matchPercentage = Math.max(matchPercentage, 50);

  matchPercentage = Math.max(5, Math.min(99, matchPercentage));

  const reasonParts: string[] = [];
  if (matchedSkills.length > 0) {
    const topSkills = matchedSkillsInTitle.length > 0
      ? [...matchedSkillsInTitle, ...matchedSkills.filter(s => !matchedSkillsInTitle.includes(s))].slice(0, 4)
      : matchedSkills.slice(0, 4);
    reasonParts.push(`Matches your skills in ${topSkills.join(", ")}`);
  }
  if (matchedRoles.length > 0) {
    const roleNote = titleRoleMatch
      ? `closely aligns with your ${matchedRoles[0]} experience (title match)`
      : `aligns with your ${matchedRoles[0]} experience`;
    reasonParts.push(roleNote);
  }
  if (matchedDomains.length > 0) {
    reasonParts.push(`relevant to your ${matchedDomains.join(", ")} domain expertise`);
  }
  if (matchedCompanies.length > 0) {
    reasonParts.push(`at ${matchedCompanies[0]}, a company from your background`);
  }
  if (scores.seniorityAlignment >= 0.7 && precomputed.profileSeniority && jobSeniority) {
    reasonParts.push(`seniority level aligns with your ${precomputed.profileSeniority}-level profile`);
  }
  if (scores.cosineSimilarity > 0.3) {
    reasonParts.push("strong overall content alignment with your resume");
  }

  const matchReason = reasonParts.length > 0
    ? reasonParts.join("; ") + "."
    : "Matches your search criteria keywords.";

  const gapParts: string[] = [];
  const missingMustHaves = mustHaves.filter(mh => {
    const mhLower = mh.toLowerCase();
    return !wordBoundaryMatch(precomputed.profileDoc, mhLower);
  });
  if (missingMustHaves.length > 0) {
    gapParts.push(`Missing required skills: ${missingMustHaves.slice(0, 4).join(", ")}`);
  }
  if (unmatchedSkills.length > 0 && unmatchedSkills.length <= 3) {
    gapParts.push(`This posting doesn't mention ${unmatchedSkills.join(", ")} from your profile`);
  } else if (unmatchedSkills.length > 3) {
    gapParts.push(`Some of your skills aren't highlighted: ${unmatchedSkills.slice(0, 4).join(", ")}`);
  }
  if (scores.seniorityAlignment < 0.5 && precomputed.profileSeniority && jobSeniority) {
    gapParts.push(`Seniority mismatch: your profile is ${precomputed.profileSeniority}-level but this role is ${jobSeniority}-level`);
  }

  const gap = gapParts.length > 0
    ? gapParts.join(". ") + "."
    : "Strong alignment with your profile. No major gaps identified.";

  return { matchPercentage, matchReason, gap };
}

export { precomputeProfile, scoreJob, PrecomputedProfile, ProfileData, JobInput, MatchResult };
