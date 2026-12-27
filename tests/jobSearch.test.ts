import { expect, it } from "vitest";
import { jobSearchUrl } from "@/lib/jobSearch";

it("links to the job board with only the title and location", () => {
  expect(jobSearchUrl("Sales & BD Director", "Leeds")).toBe("https://uk.indeed.com/jobs?q=Sales+%26+BD+Director&l=Leeds");
  expect(jobSearchUrl("CRO", " ")).toBe("https://uk.indeed.com/jobs?q=CRO");
});
it("never sends a placeholder, and needs a title", () => {
  expect(jobSearchUrl("Sales Director [Employer 1]", "[Address]")).toBe("https://uk.indeed.com/jobs?q=Sales+Director");
  expect(jobSearchUrl("[Name]", "Leeds")).toBeNull();
});
