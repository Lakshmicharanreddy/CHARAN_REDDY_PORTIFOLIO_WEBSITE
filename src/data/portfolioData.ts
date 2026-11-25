export type SceneStageId =
  | "threshold"
  | "anatomical-reveal"
  | "brain-entry"
  | "raw-foundation"
  | "structured-thinking"
  | "intelligence-output"
  | "connect-endpoint";

export interface StageMetadata {
  index: number;
  id: SceneStageId;
  code: string;
  label: string;
  startProgress: number;
  endProgress: number;
}

export interface ProjectPlaceholder {
  id: number;
  title: string;
  status: string;
  description: string;
}

export const STAGE_DEFINITIONS: readonly StageMetadata[] = [
  {
    index: 0,
    id: "threshold",
    code: "01",
    label: "THE THRESHOLD",
    startProgress: 0.0,
    endProgress: 0.12,
  },
  {
    index: 1,
    id: "anatomical-reveal",
    code: "02",
    label: "THE MIND REVEALED",
    startProgress: 0.12,
    endProgress: 0.25,
  },
  {
    index: 2,
    id: "brain-entry",
    code: "03",
    label: "DESCENT INTO THE MIND",
    startProgress: 0.25,
    endProgress: 0.38,
  },
  {
    index: 3,
    id: "raw-foundation",
    code: "04",
    label: "RAW FOUNDATION",
    startProgress: 0.38,
    endProgress: 0.54,
  },
  {
    index: 4,
    id: "structured-thinking",
    code: "05",
    label: "STRUCTURED THINKING",
    startProgress: 0.54,
    endProgress: 0.72,
  },
  {
    index: 5,
    id: "intelligence-output",
    code: "06",
    label: "INTELLIGENCE & OUTPUT",
    startProgress: 0.72,
    endProgress: 0.88,
  },
  {
    index: 6,
    id: "connect-endpoint",
    code: "07",
    label: "CONNECT ENDPOINT",
    startProgress: 0.88,
    endProgress: 1.0,
  },
] as const;

export const PORTFOLIO_DATA = {
  identity: {
    name: "N. LAKSHMI CHARAN REDDY",
    displayName: "N. Lakshmi Charan Reddy",
    role: "Data Engineering & Analytics",
    tagline: "Turning Raw Data Into Decisions That Matter.",
    thresholdPrompt: "SCROLL UP TO MOVE FORWARD",
  },
  rawFoundation: {
    origin: [
      "From Rangampalli (near Reddipalli), Tirupati district, Andhra Pradesh",
      "Final-year B.Tech in CSE (Data Science & AI) at Dr. M.G.R. Educational and Research Institute, Chennai",
    ],
    whyData:
      "Driven by taking raw numbers—like demographic birth and death rate trends—and turning them into clear, meaningful conclusions about what is changing and why.",
    personalProfile: {
      hobbies: ["playing cricket", "deep-dive podcasts", "learning conversations"],
      favorites: {
        cricketer: "Rohit Sharma",
        actor: "Jr. NTR",
      },
    },
  },
  structuredThinking: {
    timeline: [
      {
        badge: "B.Tech",
        title: "B.Tech CSE (Data Science & AI)",
        institution: "Dr. M.G.R. Educational and Research Institute (2023–2027)",
      },
      {
        badge: "Intern",
        title: "Data Analyst Intern",
        institution: "Various organizations",
      },
    ],
    techStack: [
      "Databricks",
      "PySpark",
      "dbt",
      "ETL/ELT",
      "Medallion Architecture",
      "Power BI",
      "SQL",
      "Excel",
      "Python",
      "Java",
      "C",
    ],
  },
  intelligenceOutput: {
    projects: [
      {
        id: 1,
        title: "PIPELINE PROJECT 01 — READY TO POPULATE",
        status: "PROJECT DETAILS COMING SOON",
        description: "A space reserved for a future project showcase.",
      },
      {
        id: 2,
        title: "PIPELINE PROJECT 02 — READY TO POPULATE",
        status: "PROJECT DETAILS COMING SOON",
        description: "A space reserved for a future project showcase.",
      },
      {
        id: 3,
        title: "PIPELINE PROJECT 03 — READY TO POPULATE",
        status: "PROJECT DETAILS COMING SOON",
        description: "A space reserved for a future project showcase.",
      },
    ] as readonly ProjectPlaceholder[],
  },
  connectEndpoint: {
    linkedin: "https://www.linkedin.com/in/nagireddy-lakshmi-charan-reddy-812309303/",
    github: "https://github.com/Lakshmicharanreddy/",
    email: "nagireddylakshmicharan@gmail.com",
    phone: "+91 9398840472",
  },
} as const;
