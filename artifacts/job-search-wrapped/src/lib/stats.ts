import { Application } from "../hooks/use-applications";

export interface WeeklyCount {
  week: string;
  count: number;
}

export interface CompanyWithTier {
  company: string;
  role: string;
  status: Application["status"];
  tier: "S" | "A" | "B" | "F";
  dateApplied: string;
}

export interface WrappedStats {
  totalApplications: number;
  totalInterviews: number;
  totalOffers: number;
  totalGhosts: number;
  totalRejections: number;
  peakWeek: string | null;
  peakWeekCount: number | null;
  persona: string;
  applicationsPerWeek: WeeklyCount[];
  daysSearching: number;
  searchStartDate: string | null;
  ghostRate: number;
  responseRate: number;
  maxStreak: number;
  currentStreak: number;
  appsThisWeek: number;
  avgAppsPerWeek: number;
  daysToFirstInterview: number | null;
  finalRoundRejections: number;
  companiesWithTier: CompanyWithTier[];
  inferredIndustry: string;
  faangCompanies: string[];
  maxConsecutiveRejections: number;
  uniqueIndustryCount: number;
}

const FAANG = ["google", "meta", "apple", "amazon", "netflix", "microsoft", "alphabet", "facebook"];

const ROLE_KEYWORDS: [string, string][] = [
  ["software", "Software Engineering"], ["engineer", "Software Engineering"],
  ["frontend", "Software Engineering"], ["backend", "Software Engineering"],
  ["fullstack", "Software Engineering"], ["developer", "Software Engineering"],
  ["swe", "Software Engineering"], ["ios", "Software Engineering"], ["android", "Software Engineering"],
  ["data", "Data Engineering"], ["analytics", "Data Engineering"],
  ["machine learning", "Data Engineering"], ["ml ", "Data Engineering"], ["scientist", "Data Engineering"],
  ["product manager", "Product Management"], [" pm ", "Product Management"],
  ["design", "Design"], [" ux", "Design"], [" ui ", "Design"],
  ["marketing", "Marketing"], ["growth", "Marketing"], ["seo", "Marketing"],
  ["finance", "Finance"], ["accounting", "Finance"], ["financial", "Finance"],
  ["sales", "Sales"], ["account executive", "Sales"], ["revenue", "Sales"],
];

export function inferIndustry(apps: Application[]): string {
  const counts: Record<string, number> = {};
  for (const app of apps) {
    const lower = ` ${app.role.toLowerCase()} `;
    for (const [kw, industry] of ROLE_KEYWORDS) {
      if (lower.includes(kw)) {
        counts[industry] = (counts[industry] || 0) + 1;
        break;
      }
    }
  }
  if (Object.keys(counts).length === 0) return "Software Engineering";
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
}

export function inferUniqueIndustries(apps: Application[]): number {
  const industries = new Set<string>();
  for (const app of apps) {
    const lower = ` ${app.role.toLowerCase()} `;
    for (const [kw, industry] of ROLE_KEYWORDS) {
      if (lower.includes(kw)) {
        industries.add(industry);
        break;
      }
    }
  }
  return industries.size;
}

function getWeekStr(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() - day);
  return d.toISOString().split("T")[0];
}

const EMPTY: WrappedStats = {
  totalApplications: 0, totalInterviews: 0, totalOffers: 0, totalGhosts: 0, totalRejections: 0,
  peakWeek: null, peakWeekCount: null, persona: "The Grindset", applicationsPerWeek: [],
  daysSearching: 0, searchStartDate: null, ghostRate: 0, responseRate: 0,
  maxStreak: 0, currentStreak: 0, appsThisWeek: 0, avgAppsPerWeek: 0,
  daysToFirstInterview: null, finalRoundRejections: 0, companiesWithTier: [],
  inferredIndustry: "Software Engineering", faangCompanies: [], maxConsecutiveRejections: 0, uniqueIndustryCount: 0,
};

export function computeStats(apps: Application[]): WrappedStats {
  if (apps.length === 0) return EMPTY;

  const sorted = [...apps].sort((a, b) => a.dateApplied.localeCompare(b.dateApplied));

  let totalInterviews = 0, totalOffers = 0, totalGhosts = 0, totalRejections = 0, finalRoundRejections = 0;
  const weeklyCounts: Record<string, number> = {};
  const appDaySet = new Set<string>();
  const faangSet = new Set<string>();
  const companiesWithTier: CompanyWithTier[] = [];
  let daysToFirstInterview: number | null = null;
  let consecutiveRejections = 0;
  let maxConsecutiveRejections = 0;

  const firstDate = new Date(sorted[0].dateApplied);

  for (const app of sorted) {
    const isInterview = ["Phone Screen", "Technical", "Final Round", "Offer"].includes(app.status);
    if (isInterview) totalInterviews++;
    if (app.status === "Offer") totalOffers++;
    if (app.status === "Ghosted") totalGhosts++;
    if (app.status === "Rejected") {
      totalRejections++;
      consecutiveRejections++;
    } else if (app.status === "Final Round") {
      finalRoundRejections++;
      consecutiveRejections = 0;
    } else if (app.status !== "Applied") {
      consecutiveRejections = 0;
    }
    maxConsecutiveRejections = Math.max(maxConsecutiveRejections, consecutiveRejections);

    const weekStr = getWeekStr(new Date(app.dateApplied));
    weeklyCounts[weekStr] = (weeklyCounts[weekStr] || 0) + 1;
    appDaySet.add(app.dateApplied.split("T")[0]);

    const coLower = app.company.toLowerCase();
    for (const f of FAANG) {
      if (coLower.includes(f)) { faangSet.add(app.company); break; }
    }

    let tier: "S" | "A" | "B" | "F";
    if (isInterview) tier = "S";
    else if (app.status === "Rejected") tier = "A";
    else if (app.status === "Ghosted") tier = "F";
    else tier = "B";
    companiesWithTier.push({ company: app.company, role: app.role, status: app.status, tier, dateApplied: app.dateApplied });

    if (daysToFirstInterview === null && isInterview) {
      daysToFirstInterview = Math.round((new Date(app.dateApplied).getTime() - firstDate.getTime()) / 86400000);
    }
  }

  const applicationsPerWeek = Object.entries(weeklyCounts)
    .map(([week, count]) => ({ week, count }))
    .sort((a, b) => a.week.localeCompare(b.week));

  let peakWeek: string | null = null, peakWeekCount: number | null = null;
  if (applicationsPerWeek.length > 0) {
    const peak = [...applicationsPerWeek].sort((a, b) => b.count - a.count)[0];
    peakWeek = peak.week; peakWeekCount = peak.count;
  }

  const dayStrings = [...appDaySet].sort();
  let maxStreak = dayStrings.length > 0 ? 1 : 0;
  let curStreak = 1;
  for (let i = 1; i < dayStrings.length; i++) {
    const diff = Math.round((new Date(dayStrings[i]).getTime() - new Date(dayStrings[i - 1]).getTime()) / 86400000);
    if (diff === 1) { curStreak++; maxStreak = Math.max(maxStreak, curStreak); }
    else curStreak = 1;
  }

  let currentStreak = 0;
  const todayStr = new Date().toISOString().split("T")[0];
  for (let i = 0; i < 365; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const s = d.toISOString().split("T")[0];
    if (appDaySet.has(s)) currentStreak++;
    else if (i > 0) break;
  }

  const thisWeek = getWeekStr(new Date());
  const appsThisWeek = weeklyCounts[thisWeek] || 0;
  const avgAppsPerWeek = applicationsPerWeek.length > 0
    ? Math.round((apps.length / applicationsPerWeek.length) * 10) / 10
    : 0;

  const ghostRate = Math.round((totalGhosts / apps.length) * 100);
  const responded = totalInterviews + totalRejections;
  const responseRate = Math.round((responded / apps.length) * 100);

  const daysSearching = Math.max(1, Math.round((Date.now() - firstDate.getTime()) / 86400000));

  const interviewRate = apps.length > 0 ? totalInterviews / apps.length : 0;
  let persona = "The Grindset";
  if (totalOffers > 0) persona = "The Closer";
  else if (totalInterviews > 2 && totalOffers === 0) persona = "The Almost";
  else if (apps.length > 50 && interviewRate < 0.1) persona = "Spray & Pray Warrior";
  else if (apps.length <= 20 && interviewRate >= 0.3) persona = "The Sniper";

  void todayStr;

  return {
    totalApplications: apps.length, totalInterviews, totalOffers, totalGhosts, totalRejections,
    peakWeek, peakWeekCount, persona, applicationsPerWeek,
    daysSearching, searchStartDate: sorted[0].dateApplied,
    ghostRate, responseRate, maxStreak, currentStreak, appsThisWeek, avgAppsPerWeek,
    daysToFirstInterview, finalRoundRejections, companiesWithTier,
    inferredIndustry: inferIndustry(apps), faangCompanies: [...faangSet],
    maxConsecutiveRejections, uniqueIndustryCount: inferUniqueIndustries(apps),
  };
}
