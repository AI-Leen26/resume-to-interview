import { expect, it } from "vitest";
import { emailChoices } from "@/lib/config/contact";

it("fills in the address and subject for every way of emailing", () => {
  const choices = emailChoices({ email: "team@example.com", subject: "Hello there" });
  expect(choices).toHaveLength(3);
  for (const { href } of choices) {
    expect(decodeURIComponent(href)).toContain("team@example.com");
    expect(href).toContain("Hello%20there");
  }
});
