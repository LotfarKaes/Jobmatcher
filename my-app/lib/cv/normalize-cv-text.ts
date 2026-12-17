/**
 * Normalize noisy CV / PDF text so dictionary matching and Groq see standard tech spellings
 * (e.g. "DOT Net" → "dotnet", "HTML/CSS" → "HTML CSS").
 */
export function normalizeCvTextForParsing(text: string): string {
  let s = text.replace(/\s+/g, " ").trim();

  s = s.replace(/\bc\s*#\s*programming\b/gi, "C#");
  s = s.replace(/\bc\s*#/gi, "C#");

  s = s.replace(/\basp\.?\s*net\s*mvc\b/gi, "{{ASP_NET_MVC}}");
  s = s.replace(/\basp\.?\s*net\b/gi, "{{ASP_NET}}");
  s = s.replace(/\bd\.?\s*o\.?\s*t\.?\s+net\b/gi, "dotnet");
  s = s.replace(/\bdot\s+net\b/gi, "dotnet");
  s = s.replace(/\b\.net\b/gi, "dotnet");
  s = s.replace(/\{\{ASP_NET_MVC\}\}/g, "ASP.NET MVC");
  s = s.replace(/\{\{ASP_NET\}\}/g, "ASP.NET");

  s = s.replace(/\breact\.?\s*js\b/gi, "React");
  s = s.replace(/\bangular\.?\s*js\b/gi, "Angular");
  s = s.replace(/\bvue\.?\s*js\b/gi, "Vue");
  s = s.replace(/\bnode\.?\s*js\b/gi, "Node.js");
  s = s.replace(/\bknockout\.?\s*js\b/gi, "Knockout");
  s = s.replace(/\bnext\.?\s*js\b/gi, "Next.js");
  s = s.replace(/\bentity\s+framework\b/gi, "Entity Framework");

  s = s.replace(/\bhtml\s*\/\s*css\b/gi, "HTML CSS");
  s = s.replace(/\bhtml5\b/gi, "HTML");
  s = s.replace(/\bcss3\b/gi, "CSS");

  s = s.replace(/\btypescript\b/gi, "TypeScript");
  s = s.replace(/\bjavascript\b/gi, "JavaScript");
  s = s.replace(/\bjquery\b/gi, "jQuery");
  s = s.replace(/\bbootstrap\b/gi, "Bootstrap");

  s = s.replace(/\bsoftware\s+developer\b/gi, "Software developer");
  s = s.replace(/\bjunior\s+dotnet\s+developer\b/gi, "Junior dotnet developer");

  return s.replace(/\s+/g, " ").trim();
}