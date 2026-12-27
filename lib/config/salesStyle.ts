/** The choices for "Where did most of your results come from?", in the order shown. */
export const SALES_STYLE = "Sales style";
export const salesStyles: { label: string; profile: string; inShort?: string; focus: string }[] = [
  { label: "Winning new customer logos", profile: "Hunter", inShort: "Wins the customer.", focus: "New customer acquisition." },
  { label: "Growing existing customer accounts", profile: "Farmer", inShort: "Grows the customer relationship.", focus: "Account development, retention and revenue growth." },
  { label: "Unlocking untapped opportunities within existing customers", profile: "Miner", inShort: "Uncovers additional opportunities within the customer organisation.", focus: "Penetrating new business units, buying centres and stakeholder groups." },
  { label: "Generating revenue through partners and alliances", profile: "Channel / Alliance Seller", focus: "Partner-led, indirect and co-selling opportunities." },
  { label: "Winning back lost or dormant customers", profile: "Win-back Specialist", focus: "Reactivating former or disengaged customer accounts." },
  { label: "Securing major strategic deals", profile: "Strategic Deal Maker", focus: "Complex, high-value, transformational sales opportunities." },
  { label: "Protecting and renewing existing revenue", profile: "Retention Specialist", focus: "Contract renewals, customer retention and competitive defence." },
  { label: "Developing new markets", profile: "Market Maker", focus: "Opening new territories, industry verticals or customer segments." },
];
export const RANKS = ["Primary", "Secondary"] as const;

/** Checks the percentages typed. Returns a message, or null if they are fine. Blank is allowed. */
export function shareProblem(choices: string[], shares: Record<string, string>): string | null {
  const given = choices.map((c) => (shares[c] ?? "").trim()).filter(Boolean);
  if (given.some((g) => !/^\d{1,3}$/.test(g) || Number(g) < 1 || Number(g) > 100)) return "Enter each percentage as a whole number from 1 to 100, or leave it blank.";
  if (given.reduce((n, g) => n + Number(g), 0) > 100) return "Your two percentages add up to more than 100. Please check them.";
  return null;
}

/** The candidate's selection in words. This is what becomes evidence. */
export const describeSales = (choices: string[], shares: Record<string, string>) =>
  choices.map((c, i) => {
    const profile = salesStyles.find((s) => s.label === c)?.profile;
    const share = (shares[c] ?? "").trim();
    return `${RANKS[i] ?? "Other"} source of results: ${c}${profile ? ` (${profile})` : ""}${share ? `, about ${share}% of revenue` : ""}`;
  }).join(". ");
