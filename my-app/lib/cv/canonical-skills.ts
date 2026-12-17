/** Map LLM / noisy skill strings to labels we search and display. */
export function canonicalizeSkillPhrase(raw: string): string[] {
  const phrase = raw.replace(/\s+/g, " ").trim();
  if (!phrase) return [];
  const lower = phrase.toLowerCase();
  const out: string[] = [];

  const push = (label: string) => {
    if (!out.some((item) => item.toLowerCase() === label.toLowerCase())) out.push(label);
  };

  push(phrase);

  if (/\bdotnet|\.net|c#|asp\.net/i.test(lower)) {
    push("C#");
    push(".NET");
  }
  if (/asp\.net|mvc/i.test(lower)) push("ASP.NET MVC");
  if (/react/i.test(lower)) push("React");
  if (/angular/i.test(lower)) push("Angular");
  if (/vue/i.test(lower)) push("Vue");
  if (/typescript/i.test(lower)) push("TypeScript");
  if (/javascript|js\b/i.test(lower) && !/angular|react|node/i.test(lower)) push("JavaScript");
  if (/jquery/i.test(lower)) push("jQuery");
  if (/html/i.test(lower)) push("HTML");
  if (/css/i.test(lower)) push("CSS");
  if (/sql/i.test(lower)) push("SQL");
  if (/entity\s*framework/i.test(lower)) push("Entity Framework");
  if (/bootstrap/i.test(lower)) push("Bootstrap");
  if (/junior/i.test(lower) && /developer|utvecklare|dotnet|\.net|c#/i.test(lower)) {
    push("Junior utvecklare");
  }

  return out;
}

export function expandCanonicalSkills(phrases: string[], limit = 12): string[] {
  const out: string[] = [];
  for (const phrase of phrases) {
    for (const skill of canonicalizeSkillPhrase(phrase)) {
      if (out.length >= limit) return out;
      if (!out.some((item) => item.toLowerCase() === skill.toLowerCase())) out.push(skill);
    }
  }
  return out;
}