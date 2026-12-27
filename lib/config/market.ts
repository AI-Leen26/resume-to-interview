/** Everything specific to the UK market lives here. */
export const market = {
  locale: "en-GB",
  cv: "CV",
  currency: "£",
  spelling: "British English",
  jobBoard: { name: "Indeed UK", searchUrl: "https://uk.indeed.com/jobs", titleParam: "q", locationParam: "l" },
} as const;
