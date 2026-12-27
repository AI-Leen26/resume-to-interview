/**
 * The choices for the "Business context" question, in the order shown.
 * Only the label a candidate picks becomes evidence. The meaning is there to
 * help them choose, so it is never treated as something they said they did.
 */
export const businessContexts: { label: string; meaning: string }[] = [
  { label: "Start-up / Build", meaning: "Establishing a commercial function, developing a go-to-market strategy and securing initial customers." },
  { label: "Growth", meaning: "Accelerating revenue, winning market share and expanding the customer base." },
  { label: "Scale-up", meaning: "Building the people, processes and infrastructure to support rapid, sustainable growth." },
  { label: "Steady state", meaning: "Maintaining revenue, profitability, customer retention and operational stability." },
  { label: "Transformation", meaning: "Repositioning a business, modernising its commercial model or responding to technological disruption, including AI." },
  { label: "Turnaround / Rescue", meaning: "Reversing declining performance, restoring profitability and rebuilding customer confidence." },
  { label: "Market expansion", meaning: "Entering new geographies, industry sectors or customer segments." },
  { label: "Merger / Acquisition / Integration", meaning: "Integrating businesses, commercial teams, customer portfolios and operating models." },
  { label: "Consolidation / Optimisation", meaning: "Improving margins, reducing costs and rationalising commercial resources." },
  { label: "Exit readiness", meaning: "Preparing a business for sale, investment, an IPO or private equity exit." },
];

export const BUSINESS_CONTEXT = "Business context";

export const meaningOf = (topic: string, option: string) =>
  topic === BUSINESS_CONTEXT ? businessContexts.find((c) => c.label === option)?.meaning : undefined;
