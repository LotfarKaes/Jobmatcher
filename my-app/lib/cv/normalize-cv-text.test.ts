import { describe, expect, it } from "vitest";
import { normalizeCvTextForParsing } from "./normalize-cv-text";

describe("normalizeCvTextForParsing", () => {
  it("normalizes DOT Net and ASP.NET MVC from template CV wording", () => {
    const raw = `Junior DOT Net Developer. Skills: HTML/CSS, jQuery, ASP.NET MVC, C# Programming. React.js AngularJS Bootstrap`;
    const normalized = normalizeCvTextForParsing(raw);
    expect(normalized.toLowerCase()).toContain("dotnet");
    expect(normalized).toMatch(/ASP\.NET MVC/i);
    expect(normalized).toMatch(/React/i);
    expect(normalized).toMatch(/jQuery/i);
    expect(normalized).toMatch(/C#/i);
  });
});