import { BUSINESS_CONTEXT, businessContexts } from "./businessContext";
import { SALES_STYLE, salesStyles } from "./salesStyle";

/** Questions whose choices are set by us, whatever the AI suggested. */
export function withFixedOptions<Q extends { topic: string; kind: "options" | "text"; options: string[]; multiple: boolean }>(q: Q): Q {
  const list = q.topic === BUSINESS_CONTEXT ? businessContexts : q.topic === SALES_STYLE ? salesStyles : null;
  return list ? { ...q, kind: "options", options: list.map((c) => c.label), multiple: true } : q;
}

/** Earlier wording of choices, so work already saved carries over. */
const renamed: Record<string, string> = {
  "Turnaround or rescue": "Turnaround / Rescue",
  "Winning new business": "Winning new customer logos",
  "Growing existing accounts": "Growing existing customer accounts",
};
export const currentChoices = (choices: string[], options: string[]) =>
  choices.map((c) => (options.includes(c) ? c : renamed[c] ?? c)).filter((c) => options.includes(c));
