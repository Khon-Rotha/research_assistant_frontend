import type { ResearchSession } from "@/types/api";

export type StageState = "pending" | "running" | "completed" | "failed" | "cancelled";

export type StageId =
  | "planning"
  | "queries"
  | "searching"
  | "reading"
  | "analyzing"
  | "synthesizing"
  | "reporting";

export interface ResearchStageItem {
  id: StageId;
  stepNumber: number;
  title: string;
  description: string;
  state: StageState;
  timestamp?: string | null;
}

const STAGE_DEFINITIONS: Array<{
  id: StageId;
  stepNumber: number;
  title: string;
  description: string;
}> = [
  {
    id: "planning",
    stepNumber: 1,
    title: "Planning Research",
    description: "Defining the research objective and core questions for the topic.",
  },
  {
    id: "queries",
    stepNumber: 2,
    title: "Generating Search Queries",
    description: "Formulating targeted web queries aligned with the research plan.",
  },
  {
    id: "searching",
    stepNumber: 3,
    title: "Searching the Web",
    description: "Retrieving, validating, and deduplicating authoritative web sources via Tavily.",
  },
  {
    id: "reading",
    stepNumber: 4,
    title: "Reading Web Pages",
    description: "Safely fetching and extracting readable article text from collected URLs.",
  },
  {
    id: "analyzing",
    stepNumber: 5,
    title: "Analyzing Sources",
    description: "Evaluating source coverage, evidence quality, and remaining research gaps.",
  },
  {
    id: "synthesizing",
    stepNumber: 6,
    title: "Synthesizing Findings",
    description: "Connecting key findings and comparative insights to traceable citations.",
  },
  {
    id: "reporting",
    stepNumber: 7,
    title: "Generating Research Report",
    description: "Rendering the structured Markdown, PDF, and DOCX reports.",
  },
];

/**
 * Derives honest 7-stage progress strictly from actual backend session state,
 * plan presence, iteration counter, progress message, and report status.
 * Never fabricates completion for stages the backend has not reached.
 */
export function deriveResearchStages(session: ResearchSession): {
  stages: ResearchStageItem[];
  activeStageIndex: number;
  progressPercent: number;
} {
  const msg = (session.progress_message || "").toLowerCase();
  const hasPlan = Boolean(session.plan);

  let activeIndex = 0;

  if (session.status === "completed") {
    return {
      stages: STAGE_DEFINITIONS.map((def) => ({
        ...def,
        state: "completed",
        timestamp: session.updated_at,
      })),
      activeStageIndex: STAGE_DEFINITIONS.length - 1,
      progressPercent: 100,
    };
  }

  if (session.status === "pending") {
    return {
      stages: STAGE_DEFINITIONS.map((def) => ({
        ...def,
        state: "pending",
      })),
      activeStageIndex: 0,
      progressPercent: 5,
    };
  }

  if (msg.includes("generating markdown") || msg.includes("pdf") || msg.includes("docx")) {
    activeIndex = 6;
  } else if (msg.includes("synthesizing") || msg.includes("drafting") || msg.includes("writing detailed")) {
    activeIndex = 5;
  } else if (msg.includes("finish accepted") || (session.current_iteration >= 3 && hasPlan)) {
    activeIndex = 4;
  } else if (msg.includes("read source") || msg.includes("web_reader")) {
    activeIndex = 3;
  } else if (msg.includes("searched") || msg.includes("web_search") || session.current_iteration >= 1) {
    activeIndex = 2;
  } else if (hasPlan) {
    activeIndex = 1;
  } else {
    activeIndex = 0;
  }

  const terminalOverride: StageState | null =
    session.status === "failed"
      ? "failed"
      : session.status === "cancelled"
        ? "cancelled"
        : null;

  const stages: ResearchStageItem[] = STAGE_DEFINITIONS.map((def, idx) => {
    if (idx < activeIndex) {
      return {
        ...def,
        state: "completed",
        timestamp: idx === 0 && hasPlan ? session.updated_at : null,
      };
    }
    if (idx === activeIndex) {
      return {
        ...def,
        state: terminalOverride ?? "running",
        timestamp: session.updated_at,
      };
    }
    return {
      ...def,
      state: "pending",
      timestamp: null,
    };
  });

  const basePercent = Math.round(((activeIndex + 0.5) / STAGE_DEFINITIONS.length) * 100);
  const progressPercent =
    session.status === "running" ? Math.min(95, Math.max(10, basePercent)) : basePercent;

  return { stages, activeStageIndex: activeIndex, progressPercent };
}
