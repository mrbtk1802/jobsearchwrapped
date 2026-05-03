export interface IndustryBenchmarkData {
  avgResponseRate: number;
  avgInterviewRate: number;
  avgDaysToFirstInterview: number;
  avgAppsPerWeek: number;
  tipWhenBelowAvg: string;
}

export const BENCHMARKS: Record<string, IndustryBenchmarkData> = {
  "Software Engineering": {
    avgResponseRate: 15,
    avgInterviewRate: 12,
    avgDaysToFirstInterview: 21,
    avgAppsPerWeek: 2.8,
    tipWhenBelowAvg: "Try tailoring your resume to each job description. ATS filters reject ~75% of generic submissions before a human sees them.",
  },
  "Data Engineering": {
    avgResponseRate: 18,
    avgInterviewRate: 14,
    avgDaysToFirstInterview: 18,
    avgAppsPerWeek: 2.4,
    tipWhenBelowAvg: "Highlight specific tools (dbt, Spark, Airflow) and quantify your pipeline scale — 'processed 10TB/day' beats 'managed data pipelines'.",
  },
  "Product Management": {
    avgResponseRate: 12,
    avgInterviewRate: 8,
    avgDaysToFirstInterview: 25,
    avgAppsPerWeek: 1.8,
    tipWhenBelowAvg: "A strong 'why this company' cover letter dramatically improves PM response rates. Generic applications get screened out fast.",
  },
  "Design": {
    avgResponseRate: 20,
    avgInterviewRate: 16,
    avgDaysToFirstInterview: 15,
    avgAppsPerWeek: 2.2,
    tipWhenBelowAvg: "Portfolio quality beats resume quality in design. Lead with your 3 strongest case studies and make the problem-solving process visible.",
  },
  "Marketing": {
    avgResponseRate: 22,
    avgInterviewRate: 18,
    avgDaysToFirstInterview: 12,
    avgAppsPerWeek: 3.2,
    tipWhenBelowAvg: "Show metrics everywhere — 'increased CTR by 40%' beats 'managed email campaigns' every time.",
  },
  "Finance": {
    avgResponseRate: 14,
    avgInterviewRate: 10,
    avgDaysToFirstInterview: 30,
    avgAppsPerWeek: 2.1,
    tipWhenBelowAvg: "Target boutique firms alongside big banks — response rates are 2x higher at firms under 500 employees.",
  },
  "Sales": {
    avgResponseRate: 28,
    avgInterviewRate: 24,
    avgDaysToFirstInterview: 10,
    avgAppsPerWeek: 4.1,
    tipWhenBelowAvg: "Cold outreach to the hiring manager directly converts at 3x the rate of applying through LinkedIn or a job board.",
  },
};
