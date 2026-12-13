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

export type RawFoundationInstallationId =
  | "my-story"
  | "education"
  | "beyond-technology"
  | "how-i-learn";

export interface RawFoundationInstallationData {
  id: RawFoundationInstallationId;
  number: string;
  title: string;
  subtitle: string;
  shortDescription: string;
  lead: string;
  highlights: readonly { label: string; value: string; href?: string }[];
  notes: readonly string[];
}

export type StructuredThinkingTargetId =
  | "central-structure"
  | "technical-toolkit"
  | "data-engineering"
  | "analytics"
  | "engineering-approach";

export interface PipelineStageData {
  step: string;
  id: string;
  title: string;
  summary: string;
  details: string;
}

export interface ToolkitCategoryData {
  category: string;
  items: readonly { name: string; usage: string; context: string }[];
}

export interface StructuredThinkingItemData {
  id: StructuredThinkingTargetId;
  number: string;
  title: string;
  subtitle: string;
  shortDescription: string;
  lead: string;
  isCentral?: boolean;
  toolkitCategories?: readonly ToolkitCategoryData[];
  pipelineStages?: readonly PipelineStageData[];
  approachSteps?: readonly { step: string; title: string; detail: string }[];
  bullets?: readonly { label: string; text: string }[];
}

export type RetailFlowViewId =
  | "overview"
  | "architecture"
  | "ingestion-delta"
  | "dbt-models"
  | "orchestration-validation";

export interface RetailFlowMetricItem {
  label: string;
  value: string;
  detail: string;
}

export interface RetailFlowAttributionItem {
  scope: string;
  ownership: "Personal Engineering" | "AI-Guided / Collaborative";
  detail: string;
}

export interface RetailFlowArchitectureNode {
  id: string;
  stageNumber: string;
  title: string;
  subtitle: string;
  summary: string;
  artifacts: readonly string[];
  details: readonly string[];
}

export interface RetailFlowValidationMetric {
  id: string;
  ratio: string;
  label: string;
  scope: string;
  status: "Verified";
}

export interface RetailFlowCaseStudyData {
  id: "retailflow-monument";
  eyebrow: string;
  title: string;
  subtitle: string;
  repositoryUrl: string;
  repositoryLabel: string;
  shortDescription: string;
  overview: {
    summary: string;
    scopeNote: string;
    keyMetrics: readonly RetailFlowMetricItem[];
    attribution: readonly RetailFlowAttributionItem[];
  };
  architecture: {
    summary: string;
    nodes: readonly RetailFlowArchitectureNode[];
    orchestrationLayer: {
      title: string;
      badge: string;
      summary: string;
      coordinates: readonly string[];
      capabilities: readonly string[];
    };
  };
  ingestionDelta: {
    summary: string;
    sourceDatasets: readonly string[];
    qualityControls: readonly { title: string; detail: string }[];
    medallionLayers: readonly {
      layer: "Bronze" | "Silver" | "Gold";
      role: string;
      mechanism: string;
    }[];
  };
  dbtModels: {
    summary: string;
    layerCounts: readonly { layer: string; count: string; detail: string }[];
    martTables: {
      facts: readonly { name: string; materialization: string; detail: string }[];
      dimensions: readonly { name: string; detail: string }[];
    };
    snapshots: readonly { name: string; strategy: string; trackedColumns: string }[];
    knownLimitation: {
      title: string;
      field: string;
      detail: string;
    };
  };
  orchestrationValidation: {
    summary: string;
    schedule: {
      cadence: string;
      platform: string;
      alerting: string;
      tasks: readonly string[];
    };
    primaryScorecard: readonly RetailFlowValidationMetric[];
    secondaryNote: {
      title: string;
      detail: string;
    };
  };
}

export type VisualizationCategory = "power-bi" | "tableau" | "python";

export interface VisualizationGalleryItem {
  id: string;
  title: string;
  category: VisualizationCategory;
  technology: string;
  description: string;
  thumbnailUrl?: string;
  externalUrl?: string;
  externalLabel?: string;
}

export interface TableauDashboardItem {
  id: string;
  number: string;
  title: string;
  description: string;
  url: string;
  thumbnailUrl?: string;
}

export interface PowerBiProjectData {
  id: string;
  eyebrow: string;
  title: string;
  technology: string;
  description: string;
  repositoryUrl: string;
  repositoryLabel: string;
  thumbnailUrl?: string;
}

export interface SupportingProjectItem {
  id: string;
  number: string;
  title: string;
  category: string;
  description: string;
  technologies?: readonly string[];
  repositoryUrl: string;
}

export interface RetailFlowLandingData {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  description: string;
  technologies: readonly string[];
  highlights: readonly string[];
  verifiedResults: readonly { ratio: string; detail: string }[];
  contribution: string;
  repositoryUrl: string;
  repositoryLabel: string;
  caseStudyStatus: string;
}

export interface RetailFlowDedicatedStudyData {
  overview: {
    summary: string;
    objective: string;
  };
  architecture: {
    summary: string;
    orchestration: {
      title: string;
      detail: string;
      connects: readonly string[];
    };
    stages: readonly {
      step: string;
      title: string;
      layerType: "Source" | "Compute" | "Delta Storage" | "dbt + Delta Silver" | "dbt Analytical Gold";
      detail: string;
    }[];
    distinctionNote: string;
  };
  implementation: readonly {
    number: string;
    title: string;
    points: readonly string[];
    note?: string;
  }[];
  validation: {
    summary: string;
    caveat: string;
  };
  contributionPoints: readonly string[];
  repositoryCtaLabel: string;
  scopeBoundaryNote: string;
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
    installations: [
      {
        id: "my-story",
        number: "01",
        title: "MY STORY",
        subtitle: "ORIGIN & DIRECTION",
        shortDescription:
          "Final-year CSE (Data Science & AI) student drawn to Data Engineering and Analytics.",
        lead: "I am N. Lakshmi Charan Reddy, a final-year B.Tech CSE (Data Science & AI) student with a focused interest in Data Engineering and Analytics.",
        highlights: [
          { label: "IDENTITY", value: "N. Lakshmi Charan Reddy" },
          {
            label: "ACADEMIC TRACK",
            value: "Final-year B.Tech CSE (Data Science & AI)",
          },
          { label: "FOCUS", value: "Data Engineering & Analytics" },
        ],
        notes: [
          "Motivated by curiosity, understanding how problems work beneath the surface, and continuous learning.",
          "Drawn to taking raw numbers and turning them into clear, meaningful conclusions about what is changing and why.",
        ],
      },
      {
        id: "education",
        number: "02",
        title: "EDUCATION",
        subtitle: "ACADEMIC FOUNDATION",
        shortDescription:
          "B.Tech CSE (Data Science & AI) at Dr. M.G.R. Educational and Research Institute.",
        lead: "Building a structured computer science, data science, and artificial intelligence foundation.",
        highlights: [
          { label: "DEGREE", value: "B.Tech CSE (Data Science & AI)" },
          {
            label: "INSTITUTION",
            value: "Dr. M.G.R. Educational and Research Institute",
            href: "https://drmgrdu.ac.in/about/about-university/",
          },
          { label: "TIMELINE", value: "2023–2027" },
        ],
        notes: [
          "Undergraduate studies focused on computer science fundamentals, data science, and AI.",
        ],
      },
      {
        id: "beyond-technology",
        number: "03",
        title: "BEYOND TECHNOLOGY",
        subtitle: "PERSONAL INTERESTS",
        shortDescription:
          "Playing cricket, deep-dive podcasts on business strategy and health, and learning through conversation.",
        lead: "Curiosity and perspective shaped outside technical work.",
        highlights: [
          { label: "SPORT", value: "Enjoys playing cricket rather than only watching it" },
          {
            label: "FAVOURITE CRICKETER",
            value: "Rohit Sharma",
            href: "https://en.wikipedia.org/wiki/Rohit_Sharma",
          },
          {
            label: "FAVOURITE ACTOR",
            value: "Jr. NTR",
            href: "https://en.wikipedia.org/wiki/N._T._Rama_Rao_Jr.",
          },
        ],
        notes: [
          "Enjoys deep-dive podcasts covering business strategy, market entry across industries, and health.",
          "Learns naturally through open conversations and exchanging perspectives.",
        ],
      },
      {
        id: "how-i-learn",
        number: "04",
        title: "HOW I LEARN",
        subtitle: "PROBLEM-SOLVING APPROACH",
        shortDescription:
          "Understanding concepts deeply, breaking down unfamiliar problems, and connecting theory to practice.",
        lead: "A grounded approach to understanding unfamiliar domains and building clarity.",
        highlights: [
          { label: "CLARITY FIRST", value: "Understanding concepts before explaining them" },
          { label: "DIALOGUE", value: "Learning through conversations" },
        ],
        notes: [
          "Breaking unfamiliar problems into smaller, manageable parts.",
          "Connecting technical knowledge directly with practical applications.",
        ],
      },
    ] as readonly RawFoundationInstallationData[],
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
    installations: [
      {
        id: "central-structure",
        number: "CORE",
        title: "CONNECTED THINKING",
        subtitle: "CENTRAL DATA STRUCTURE",
        shortDescription:
          "How tools, data engineering, analytics, and problem-solving connect into one system.",
        lead: "Structured Thinking brings together four interconnected dimensions—turning raw inputs into reliable data foundations and clear analytical conclusions.",
        isCentral: true,
        bullets: [
          {
            label: "TECHNICAL TOOLKIT",
            text: "Provides the languages, engines, and visualization tools used to query, process, and present data.",
          },
          {
            label: "DATA ENGINEERING",
            text: "Establishes the step-by-step flow from raw ingestion through transformation, validation, and modeling.",
          },
          {
            label: "ANALYTICS",
            text: "Applies SQL exploration, business metrics, and visual reporting to interpret what the data shows.",
          },
          {
            label: "ENGINEERING APPROACH",
            text: "Guides every task with a disciplined sequence—understanding the problem before designing and validating.",
          },
        ],
      },
      {
        id: "technical-toolkit",
        number: "01",
        title: "TECHNICAL TOOLKIT",
        subtitle: "TECHNOLOGIES & USAGE",
        shortDescription:
          "SQL, PostgreSQL, Python, Databricks, PySpark, dbt, Power BI, and Excel.",
        lead: "Core technologies organized by role—distinguishing hands-on project usage from foundational familiarity.",
        toolkitCategories: [
          {
            category: "DATABASES & QUERYING",
            items: [
              {
                name: "SQL",
                usage: "Analytical querying, joins, aggregations, and data exploration.",
                context: "Applied across data analysis tasks and relational modeling.",
              },
              {
                name: "PostgreSQL",
                usage: "Relational schema design, structured storage, and SQL querying.",
                context: "Used for structured relational data workflows.",
              },
            ],
          },
          {
            category: "PROGRAMMING & PROCESSING",
            items: [
              {
                name: "Python",
                usage: "Data cleaning, scripting, and exploratory data workflows.",
                context: "Core programming language for data and analytical tasks.",
              },
              {
                name: "Databricks",
                usage: "Unified notebook and lakehouse workspace for Spark-based processing.",
                context: "Used for structured lakehouse and ETL/ELT learning workflows.",
              },
              {
                name: "Apache Spark / PySpark",
                usage: "Distributed DataFrame transformations and batch processing.",
                context: "Practiced for scalable transformation logic.",
              },
            ],
          },
          {
            category: "TRANSFORMATION & MODELING",
            items: [
              {
                name: "dbt",
                usage: "SQL-based modular transformations, layered models, and data tests.",
                context: "Used to structure staging-to-mart transformation layers.",
              },
            ],
          },
          {
            category: "REPORTING & VISUALIZATION",
            items: [
              {
                name: "Power BI",
                usage: "Interactive dashboards, KPI tracking, and visual storytelling.",
                context: "Used for presenting structured analytical findings.",
              },
              {
                name: "Excel",
                usage: "Quick data inspection, pivot tables, and tabular summaries.",
                context: "Used for initial data checks and lightweight reporting.",
              },
            ],
          },
        ],
      },
      {
        id: "data-engineering",
        number: "02",
        title: "DATA ENGINEERING",
        subtitle: "FIVE-STAGE CONCEPTUAL PIPELINE",
        shortDescription:
          "Interactive five-stage flow from raw ingestion to analytics-ready output.",
        lead: "An educational representation of how raw source data is progressively structured, checked, and modeled for reliable analysis.",
        pipelineStages: [
          {
            step: "01",
            id: "ingestion",
            title: "INGESTION",
            summary: "Bringing raw source data into a central landing layer.",
            details:
              "Collects structured or semi-structured records from source files or databases while preserving the original raw state for traceability.",
          },
          {
            step: "02",
            id: "transformation",
            title: "TRANSFORMATION",
            summary: "Cleaning, standardizing, and reshaping raw fields.",
            details:
              "Handles missing values, normalizes data types and naming conventions, and applies business rules using SQL or PySpark.",
          },
          {
            step: "03",
            id: "validation",
            title: "VALIDATION",
            summary: "Checking data quality, uniqueness, and completeness.",
            details:
              "Verifies that key constraints, null expectations, and row-level assumptions hold before downstream tables depend on the data.",
          },
          {
            step: "04",
            id: "modelling",
            title: "MODELLING",
            summary: "Organizing entities into clear analytical schemas.",
            details:
              "Structures cleaned data into well-defined fact and dimension tables (or medallion gold layers) tailored for consistent querying.",
          },
          {
            step: "05",
            id: "analytics-ready-output",
            title: "ANALYTICS-READY OUTPUT",
            summary: "Delivering trusted datasets for reporting and decisions.",
            details:
              "Exposes documented, query-friendly tables ready for SQL analysis, Power BI dashboards, and stakeholder interpretation.",
          },
        ],
      },
      {
        id: "analytics",
        number: "03",
        title: "ANALYTICS",
        subtitle: "FROM DATA TO MEANING",
        shortDescription:
          "SQL exploration, business metrics, reporting, visualization, and interpretation.",
        lead: "Turning structured datasets into clear observations that explain what is changing and why.",
        bullets: [
          {
            label: "SQL-BASED ANALYSIS & EXPLORATION",
            text: "Using targeted queries, grouping, and filtering to uncover distributions, anomalies, and underlying trends.",
          },
          {
            label: "BUSINESS METRICS & REPORTING",
            text: "Defining consistent indicators—such as demographic rate comparisons or operational summaries—so numbers remain comparable.",
          },
          {
            label: "DATA VISUALIZATION",
            text: "Building focused Power BI and tabular views that highlight key comparisons without visual clutter.",
          },
          {
            label: "INTERPRETATION OF FINDINGS",
            text: "Translating observed patterns into plain-language takeaways rather than leaving charts unexplained.",
          },
        ],
      },
      {
        id: "engineering-approach",
        number: "04",
        title: "ENGINEERING APPROACH",
        subtitle: "PROBLEM-SOLVING SEQUENCE",
        shortDescription:
          "A five-step sequence from understanding the problem to delivering meaningful outputs.",
        lead: "My practical learning and problem-solving approach when tackling an unfamiliar dataset or technical challenge.",
        approachSteps: [
          {
            step: "01",
            title: "UNDERSTAND THE PROBLEM",
            detail:
              "Clarify the core question, context, and what a useful answer actually looks like before writing code.",
          },
          {
            step: "02",
            title: "INSPECT THE DATA",
            detail:
              "Examine schemas, sample rows, edge cases, and missing values to see what the raw inputs really contain.",
          },
          {
            step: "03",
            title: "DESIGN TRANSFORMATIONS",
            detail:
              "Break the logic into clear, modular steps that clean, join, and structure the data predictably.",
          },
          {
            step: "04",
            title: "VALIDATE THE RESULTS",
            detail:
              "Cross-check counts, edge cases, and output assumptions to confirm the transformed data is accurate.",
          },
          {
            step: "05",
            title: "DELIVER MEANINGFUL OUTPUTS",
            detail:
              "Present clean datasets, queries, or visuals that directly answer the original question.",
          },
        ],
      },
    ] as readonly StructuredThinkingItemData[],
  },
  intelligenceOutput: {
    landingIntro: {
      eyebrow: "03 // INTELLIGENCE & OUTPUT",
      heading: "PROJECTS.",
      headline: "Engineering ideas into practical solutions.",
      description:
        "Data engineering, analytics and machine learning projects built through exploration, implementation and problem-solving.",
      identity:
        "N. Lakshmi Charan Reddy — Data Engineering & Analytics",
    },
    featuredRetailFlow: {
      id: "retailflow",
      eyebrow: "FEATURED CASE STUDY · 01",
      title: "RETAILFLOW",
      subtitle: "Engineering Reliable Retail Data for Analytics.",
      description:
        "An end-to-end retail ELT pipeline that processes nine retail datasets and transforms them into structured analytical models using PySpark, Databricks Delta Lake and dbt.",
      technologies: ["PySpark", "Databricks", "Delta Lake", "dbt", "SQL"],
      highlights: [
        "Nine retail source datasets.",
        "Bronze, Silver and Gold architecture.",
        "Delta MERGE and incremental processing.",
        "Seven analytical models.",
        "Two historical snapshots.",
        "Data-quality and referential-integrity validation.",
      ],
      verifiedResults: [
        {
          ratio: "9/9",
          detail: "raw tables with zero duplicate business-key groups.",
        },
        {
          ratio: "7/7",
          detail: "mart tables with zero duplicate business-key groups.",
        },
        {
          ratio: "12/12",
          detail: "referential-integrity checks passed.",
        },
      ],
      contribution:
        "Personally established the repository and project structure, wrote SQL and developed dbt models, and participated in implementation and validation. The overall architecture, ingestion strategy, investigation approach, incremental design and snapshot strategy were developed collaboratively with AI guidance.",
      repositoryUrl:
        "https://github.com/Lakshmicharanreddy/RETAIL-DATABRCIKS-PIPELINE",
      repositoryLabel: "View GitHub Repository",
      caseStudyStatus: "Explore Case Study",
    } satisfies RetailFlowLandingData,
    retailFlowStudy: {
      overview: {
        summary:
          "RetailFlow is an end-to-end retail data engineering pipeline built using PySpark, Databricks Delta Lake and dbt.",
        objective:
          "Transform multiple retail source datasets into validated, analytics-ready data while handling duplicates, conflicting updates and incremental changes.",
      },
      architecture: {
        summary:
          "Data moves from raw CSV extracts through Databricks PySpark ingestion into physical Delta Lake storage layers, where dbt staging, intermediate, and mart models produce analytics-ready tables.",
        orchestration: {
          title: "Databricks Jobs Orchestration",
          detail:
            "Coordinates ingestion notebooks and dbt execution tasks in sequence.",
          connects: ["PySpark Ingestion Tasks", "dbt Transformation Tasks"],
        },
        stages: [
          {
            step: "01",
            title: "CSV Source Datasets",
            layerType: "Source",
            detail: "Nine raw retail CSV source files.",
          },
          {
            step: "02",
            title: "PySpark Ingestion in Databricks",
            layerType: "Compute",
            detail:
              "Business-key validation, duplicate detection, record hashes, and quarantine routing.",
          },
          {
            step: "03",
            title: "Bronze / Raw Delta Tables",
            layerType: "Delta Storage",
            detail:
              "Physical Delta Lake storage preserving raw ingested records and metadata.",
          },
          {
            step: "04",
            title: "Silver / dbt Staging & Intermediate",
            layerType: "dbt + Delta Silver",
            detail:
              "Nine dbt staging models and four intermediate transformations.",
          },
          {
            step: "05",
            title: "Gold / dbt Analytical Marts",
            layerType: "dbt Analytical Gold",
            detail:
              "Seven analytical marts (five fact tables and two dimension tables).",
          },
        ],
        distinctionNote:
          "Bronze, Silver, and Gold represent physical Delta Lake storage layers, while staging, intermediate, and marts represent logical dbt transformation stages.",
      },
      implementation: [
        {
          number: "01",
          title: "Reliable Ingestion",
          points: [
            "Nine CSV source datasets ingested via PySpark.",
            "Business-key validation and exact duplicate detection.",
            "Record hashes and ingestion metadata attached per row.",
            "Invalid or conflicting records routed to quarantine.",
          ],
        },
        {
          number: "02",
          title: "Incremental Processing",
          points: [
            "Delta MERGE used for idempotent insert/update handling.",
            "Four incremental fact models in the Gold mart layer.",
            "Three-day lookback window based on effective_updated_at.",
          ],
          note: "Late-arriving changes outside the 3-day lookback window may require reconciliation or a full refresh.",
        },
        {
          number: "03",
          title: "Historical Tracking",
          points: [
            "Two timestamp-based dbt snapshots.",
            "Tracks customer and product history over time.",
            "Implements Slowly Changing Dimension (SCD) Type 2 behaviour.",
          ],
        },
        {
          number: "04",
          title: "Analytical Modelling",
          points: [
            "Nine staging models and four intermediate models.",
            "Seven marts: five fact tables and two dimension tables.",
            "Designed to preserve correct business grain and avoid join multiplication.",
          ],
        },
      ],
      validation: {
        summary:
          "Data-quality and referential-integrity validation was performed separately from successful pipeline execution.",
        caveat:
          "A successful Databricks Job run alone proves execution completion, not data correctness — explicit SQL validation checks were run to verify key uniqueness and foreign-key integrity.",
      },
      contributionPoints: [
        "Established the project and repository structure.",
        "Personally wrote SQL and developed dbt models.",
        "Participated in implementation, modifications and validation.",
        "Worked through engineering decisions and architecture planning collaboratively with AI assistance.",
      ],
      repositoryCtaLabel: "View Source Code on GitHub",
      scopeBoundaryNote:
        "Portfolio engineering project focused on reliable data modeling and validation — no commercial deployment or Power BI dashboard is claimed.",
    } satisfies RetailFlowDedicatedStudyData,
    tableauShowcase: {
      profileUrl:
        "https://public.tableau.com/app/profile/n.lakshmi.charan.reddy/vizzes",
      profileLabel: "Explore Full Tableau Public Profile",
      dashboards: [
        {
          id: "sales-customer-dashboard",
          number: "01",
          title: "Sales & Customer Dashboard",
          description:
            "Interactive Tableau dashboard tracking sales performance and customer trends.",
          url: "https://public.tableau.com/app/profile/n.lakshmi.charan.reddy/viz/SALESCUSTOMERDASHBOARDS/SalesDashboard",
        },
        {
          id: "adidas-sales-dashboard",
          number: "02",
          title: "Adidas Sales Dashboard",
          description:
            "Interactive Tableau visualization exploring Adidas retail sales across regions and products.",
          url: "https://public.tableau.com/app/profile/n.lakshmi.charan.reddy/viz/Adidas_sales_Dashboard/Dashboard1",
        },
        {
          id: "king-county-house-sales",
          number: "03",
          title: "King County House Sales",
          description:
            "Interactive Tableau dashboard examining residential property sales in King County.",
          url: "https://public.tableau.com/app/profile/n.lakshmi.charan.reddy/viz/Kingcountryhousesales_17801197794130/KINGCOUNTYHOUSESALES",
        },
        {
          id: "netflix-data-analysis",
          number: "04",
          title: "Netflix Data Analysis",
          description:
            "Interactive Tableau visualization exploring catalog distribution and content attributes on Netflix.",
          url: "https://public.tableau.com/app/profile/n.lakshmi.charan.reddy/viz/Netflix_data_analysis_17815909511420/Dashboard1",
        },
      ] as readonly TableauDashboardItem[],
    },
    powerBiProject: {
      id: "data-jobs-dashboard",
      eyebrow: "INDIVIDUAL BI PROJECT · POWER BI",
      title: "Data Jobs Dashboard",
      technology: "Power BI",
      description:
        "An individual Power BI project focused on data-role job market trends, compensation patterns, and skill demand, with project files hosted on GitHub.",
      repositoryUrl:
        "https://github.com/Lakshmicharanreddy/Power-Bi-Dashboards",
      repositoryLabel: "View Power BI Repository",
    } satisfies PowerBiProjectData,
    visualizations: [] as readonly VisualizationGalleryItem[],
    supportingProjects: [
      {
        id: "boston-house-price",
        number: "01",
        title: "Boston House Price Prediction",
        category: "Machine Learning",
        description:
          "Predictive modeling exploration focused on housing price estimation.",
        repositoryUrl:
          "https://github.com/Lakshmicharanreddy/Boston-House-Price-Prediction",
      },
      {
        id: "end-to-end-retail-sales",
        number: "02",
        title: "End-to-End Retail Sales Analysis",
        category: "Data Analytics",
        description:
          "Analytical exploration of retail sales performance and revenue drivers.",
        repositoryUrl:
          "https://github.com/Lakshmicharanreddy/End_to_End_Retail_Sales_Analysis",
      },
      {
        id: "ecommerce-performance",
        number: "03",
        title: "E-Commerce Performance Analysis",
        category: "Data Analytics",
        description:
          "Performance analysis across e-commerce orders, conversion, and fulfillment.",
        repositoryUrl:
          "https://github.com/Lakshmicharanreddy/Ecommerce-Data-Analysis",
      },
      {
        id: "customer-purchase-behavior",
        number: "04",
        title: "Customer Purchase Behavior Analysis",
        category: "Customer Analytics",
        description:
          "Behavioral analysis examining customer purchasing patterns and retention.",
        repositoryUrl:
          "https://github.com/Lakshmicharanreddy/customer-purchase-behavior-analysis",
      },
    ] as readonly SupportingProjectItem[],
    retailFlow: {
      id: "retailflow-monument",
      eyebrow: "FEATURED CASE STUDY // 01",
      title: "RETAILFLOW",
      subtitle: "Engineering Reliable Retail Data for Analytics",
      repositoryUrl: "https://github.com/Lakshmicharanreddy/RETAIL-DATABRCIKS-PIPELINE",
      repositoryLabel: "VIEW GITHUB REPOSITORY",
      shortDescription:
        "End-to-end Lakehouse pipeline transforming 9 raw Kaggle retail CSVs into 7 dbt analytical marts on Databricks & Delta Lake.",
      overview: {
        summary:
          "RetailFlow is an end-to-end retail data engineering pipeline built on Databricks, PySpark, Delta Lake, and dbt. It ingests 9 raw Kaggle e-commerce CSV datasets, enforces schema and quality checks, applies idempotent Delta Lake MERGE upserts across Bronze, Silver, and Gold layers, and models 7 analytics-ready marts (5 facts, 2 dimensions) with SCD Type 2 history.",
        scopeNote:
          "Built as an engineering portfolio project with verified pipeline runs and SQL validation checks — no commercial deployment or downstream Power BI dashboard is claimed.",
        keyMetrics: [
          {
            label: "RAW DATASETS",
            value: "9 CSVs",
            detail: "Kaggle retail source tables ingested via PySpark",
          },
          {
            label: "DBT MODELS",
            value: "9 / 4 / 7",
            detail: "9 staging, 4 intermediate, 7 mart models",
          },
          {
            label: "ANALYTICAL MARTS",
            value: "5 Facts · 2 Dims",
            detail: "4 incremental MERGE facts, 1 table fact, 2 dimensions",
          },
          {
            label: "HISTORY TRACKING",
            value: "2 Snapshots",
            detail: "SCD Type 2 timestamp snapshots in dbt",
          },
        ],
        attribution: [
          {
            scope: "Pipeline Architecture, PySpark Ingestion & Delta Lake MERGE",
            ownership: "Personal Engineering",
            detail:
              "Designed and implemented the Bronze/Silver/Gold medallion flow, schema enforcement, deduplication, and incremental MERGE upserts.",
          },
          {
            scope: "dbt Dimensional Modeling, Snapshots & Validation Queries",
            ownership: "Personal Engineering",
            detail:
              "Authored staging, intermediate, and mart SQL models, SCD Type 2 timestamp snapshots, and referential integrity validation checks.",
          },
          {
            scope: "Documentation Structure & Edge-Case Review",
            ownership: "AI-Guided / Collaborative",
            detail:
              "Used AI assistance for reviewing lookback edge cases, refactoring documentation clarity, and structuring validation checklists.",
          },
        ],
      },
      architecture: {
        summary:
          "Five core data-flow stages move raw retail files into governed analytical marts, coordinated across ingestion and transformation by Databricks Jobs.",
        nodes: [
          {
            id: "sources",
            stageNumber: "01",
            title: "9 Kaggle Retail CSVs",
            subtitle: "Raw Source Files",
            summary:
              "Nine relational retail CSV datasets covering orders, order items, customers, products, payments, reviews, returns, marketing campaigns, and sellers.",
            artifacts: [
              "orders.csv",
              "order_items.csv",
              "customers.csv",
              "products.csv",
              "payments.csv",
              "reviews.csv",
              "returns.csv",
              "campaigns.csv",
              "sellers.csv",
            ],
            details: [
              "Ingested as raw CSV extracts without pre-cleaning.",
              "Each source table is mapped 1:1 into Bronze storage and a corresponding dbt staging model.",
            ],
          },
          {
            id: "ingestion",
            stageNumber: "02",
            title: "PySpark Ingestion & Validation",
            subtitle: "Databricks Compute",
            summary:
              "PySpark notebooks read raw CSVs, enforce explicit schemas, standardize timestamps and strings, and apply pre-write data quality checks.",
            artifacts: ["Explicit StructType Schemas", "Null & Key Validation", "Ingestion Metadata"],
            details: [
              "Rejects or flags malformed records before promotion.",
              "Adds ingestion timestamps and source lineage columns for auditability.",
            ],
          },
          {
            id: "delta-lake",
            stageNumber: "03",
            title: "Delta Lake Medallion",
            subtitle: "Bronze · Silver · Gold",
            summary:
              "ACID-compliant Delta tables store raw Bronze history, deduplicated Silver entities via Delta MERGE, and curated Gold analytical tables.",
            artifacts: ["Bronze Raw Delta", "Silver MERGE Upserts", "Gold Analytical Layer"],
            details: [
              "Idempotent Delta Lake MERGE statements prevent duplicate records on re-runs.",
              "Supports time travel and atomic writes across pipeline stages.",
            ],
          },
          {
            id: "dbt-transform",
            stageNumber: "04",
            title: "dbt Transformations",
            subtitle: "9 Stg · 4 Int · 7 Mart",
            summary:
              "Modular SQL transformations clean types in staging, join business entities in intermediate models, and materialize incremental facts and dimensions.",
            artifacts: ["9 Staging Models", "4 Intermediate Models", "2 SCD Type 2 Snapshots"],
            details: [
              "Staging models standardize naming and cast types consistently.",
              "Intermediate models resolve multi-table joins before mart materialization.",
            ],
          },
          {
            id: "marts",
            stageNumber: "05",
            title: "7 Analytical Outputs",
            subtitle: "5 Facts · 2 Dimensions",
            summary:
              "Seven curated mart tables ready for downstream BI queries, reporting, and analytical consumption.",
            artifacts: [
              "fct_orders",
              "fct_order_items",
              "fct_returns",
              "fct_customer_reviews",
              "fct_marketing_campaigns",
              "dim_customers",
              "dim_products",
            ],
            details: [
              "4 fact tables use incremental MERGE; fct_marketing_campaigns is materialized as a full table.",
              "All 7 marts pass referential integrity checks against dimension keys.",
            ],
          },
        ],
        orchestrationLayer: {
          title: "Databricks Jobs",
          badge: "CROSS-CUTTING ORCHESTRATION",
          summary:
            "Coordinates both PySpark ingestion notebooks and dbt model execution on a unified weekly schedule rather than acting as a downstream stage.",
          coordinates: ["02 · PySpark Ingestion", "03 · Delta Lake", "04 · dbt Execution"],
          capabilities: [
            "Weekly Sunday scheduled workflow execution",
            "Task dependency ordering from raw ingestion through dbt marts",
            "Automated email alerts on task failure or completion",
          ],
        },
      },
      ingestionDelta: {
        summary:
          "Raw CSV ingestion uses PySpark with explicit schema enforcement and Delta Lake MERGE operations to ensure repeatable, idempotent table updates.",
        sourceDatasets: [
          "orders",
          "order_items",
          "customers",
          "products",
          "payments",
          "reviews",
          "returns",
          "marketing_campaigns",
          "sellers",
        ],
        qualityControls: [
          {
            title: "Explicit Schema Enforcement",
            detail:
              "Defines expected data types at read time in PySpark to prevent silent schema drift from CSV inference.",
          },
          {
            title: "Deduplication & Key Hygiene",
            detail:
              "Standardizes primary keys and removes duplicate rows prior to Silver layer MERGE operations.",
          },
          {
            title: "Idempotent Delta Lake MERGE",
            detail:
              "Updates matched records and inserts new keys atomically so re-running a batch never duplicates rows.",
          },
        ],
        medallionLayers: [
          {
            layer: "Bronze",
            role: "Raw Historical Landing",
            mechanism: "Stores all 9 ingested CSV datasets as Delta tables with ingestion metadata preserved.",
          },
          {
            layer: "Silver",
            role: "Cleaned & Conformed Entities",
            mechanism: "Applies type casting, deduplication, and Delta Lake MERGE upserts on business keys.",
          },
          {
            layer: "Gold",
            role: "Analytics-Ready Marts",
            mechanism: "Serves dbt-modeled fact and dimension tables with verified referential integrity.",
          },
        ],
      },
      dbtModels: {
        summary:
          "dbt structures SQL logic into 9 staging models, 4 intermediate models, 7 analytical marts, and 2 SCD Type 2 timestamp snapshots.",
        layerCounts: [
          { layer: "STAGING", count: "9", detail: "1:1 source standardization & type casting" },
          { layer: "INTERMEDIATE", count: "4", detail: "Business joins & metric pre-aggregation" },
          { layer: "MARTS", count: "7", detail: "5 fact tables + 2 dimension tables" },
          { layer: "SNAPSHOTS", count: "2", detail: "SCD Type 2 timestamp history tracking" },
        ],
        martTables: {
          facts: [
            {
              name: "fct_orders",
              materialization: "Incremental (MERGE)",
              detail: "Order-level revenue, status, and customer timestamps.",
            },
            {
              name: "fct_order_items",
              materialization: "Incremental (MERGE)",
              detail: "Line-item quantities, prices, and product/seller keys.",
            },
            {
              name: "fct_returns",
              materialization: "Incremental (MERGE)",
              detail: "Returned order items and return reason tracking.",
            },
            {
              name: "fct_customer_reviews",
              materialization: "Incremental (MERGE)",
              detail: "Customer review scores and timestamps linked to orders.",
            },
            {
              name: "fct_marketing_campaigns",
              materialization: "Table",
              detail: "Campaign performance metrics materialized as a full table.",
            },
          ],
          dimensions: [
            {
              name: "dim_customers",
              detail: "Conformed customer attributes and lifecycle metadata.",
            },
            {
              name: "dim_products",
              detail: "Product catalog attributes, categories, and pricing context.",
            },
          ],
        },
        snapshots: [
          {
            name: "Customer History Snapshot",
            strategy: "SCD Type 2 (Timestamp)",
            trackedColumns: "Tracks historical customer attribute changes using updated_at timestamps.",
          },
          {
            name: "Product History Snapshot",
            strategy: "SCD Type 2 (Timestamp)",
            trackedColumns: "Preserves historical product state transitions over time.",
          },
        ],
        knownLimitation: {
          title: "Known Engineering Trade-Off",
          field: "effective_updated_at (3-Day Lookback)",
          detail:
            "Incremental fact models use an effective_updated_at window with a 3-day lookback. Late-arriving updates older than 3 days require a full refresh to be captured.",
        },
      },
      orchestrationValidation: {
        summary:
          "Automated weekly execution via Databricks Jobs paired with explicit end-to-end validation checks across raw ingestion, marts, and foreign-key integrity.",
        schedule: {
          cadence: "Weekly (Every Sunday)",
          platform: "Databricks Jobs",
          alerting: "Automated Email Alerts",
          tasks: [
            "1. Execute PySpark Bronze/Silver ingestion & Delta MERGE notebooks",
            "2. Run dbt snapshots and staging/intermediate/mart models",
            "3. Execute validation queries and dispatch email status alerts",
          ],
        },
        primaryScorecard: [
          {
            id: "raw-datasets",
            ratio: "9 / 9",
            label: "RAW DATASETS INGESTED",
            scope: "All 9 Kaggle retail CSVs landed and schema-validated in Bronze/Silver.",
            status: "Verified",
          },
          {
            id: "analytical-marts",
            ratio: "7 / 7",
            label: "ANALYTICAL MARTS BUILT",
            scope: "5 fact tables and 2 dimension tables materialized cleanly in Gold.",
            status: "Verified",
          },
          {
            id: "referential-integrity",
            ratio: "12 / 12",
            label: "REFERENTIAL INTEGRITY CHECKS",
            scope: "All 12 fact-to-dimension foreign key relationship checks passed.",
            status: "Verified",
          },
        ],
        secondaryNote: {
          title: "Secondary Reconciliation Note",
          detail:
            "Order subtotal reconciliation was additionally cross-checked against 100,000 order records during pipeline verification as a supporting sanity check.",
        },
      },
    } satisfies RetailFlowCaseStudyData,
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
