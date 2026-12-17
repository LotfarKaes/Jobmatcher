import { describe, expect, it } from "vitest";
import {
  buildItSearchQueries,
  cvTextLooksIt,
  sanitizePhrases,
} from "./profile-sanitize";

describe("profile-sanitize IT CVs", () => {
  const dotnetCv = `
    Junior .NET Developer
    Skills: C#, ASP.NET, SQL Server, Git
    Experience building APIs with dotnet
  `;

  it("detects IT text", () => {
    expect(cvTextLooksIt(dotnetCv)).toBe(true);
  });

  it("drops junk and ungrounded Groq phrases", () => {
    const cleaned = sanitizePhrases(
      ["grafisk designer jobb", "jobb", "C#", "junior .NET utvecklare"],
      dotnetCv,
      ["C#"],
    );
    expect(cleaned).toContain("C#");
    expect(cleaned.some((item) => item.toLowerCase().includes("grafisk"))).toBe(false);
    expect(cleaned).not.toContain("jobb");
  });

  it("builds Platsbanken queries for junior .NET", () => {
    const queries = buildItSearchQueries(dotnetCv, ["Junior utvecklare"], ["C#", "SQL"]);
    expect(queries.some((q) => /junior/i.test(q) && /\.net|c#/i.test(q))).toBe(true);
  });
});