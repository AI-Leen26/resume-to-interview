import { market } from "./config/market";

/** Placeholders such as [Employer 1] mean nothing to a job board, so they are dropped. */
const plain = (t: string) => t.replace(/\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);

/** A link to the job board's own results page. Only these two fields are passed on. */
export function jobSearchUrl(title: string, location: string): string | null {
  const { searchUrl, titleParam, locationParam } = market.jobBoard;
  const what = plain(title), where = plain(location);
  if (!what) return null;
  const url = new URL(searchUrl);
  url.searchParams.set(titleParam, what);
  if (where) url.searchParams.set(locationParam, where);
  return url.toString();
}
export const suggestedTitle = plain;
