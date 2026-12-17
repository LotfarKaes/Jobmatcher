/** Labels found in a CV. `terms` are the spellings we look for. */

export type TermGroup = {
  label: string;
  terms: string[];
};

export const SKILL_TERMS: TermGroup[] = [
  { label: "React", terms: ["react", "reactjs", "react.js"] },
  { label: "TypeScript", terms: ["typescript"] },
  { label: "JavaScript", terms: ["javascript"] },
  { label: "Next.js", terms: ["next.js", "nextjs"] },
  { label: "Node.js", terms: ["node.js", "nodejs", "node"] },
  { label: "HTML", terms: ["html", "html5"] },
  { label: "CSS", terms: ["css", "css3", "tailwind"] },
  { label: "Vue", terms: ["vue", "vuejs", "vue.js"] },
  { label: "Angular", terms: ["angular"] },
  { label: "Python", terms: ["python"] },
  { label: "Java", terms: ["java"] },
  { label: "C#", terms: ["c#", ".net", "dotnet", "asp.net", "aspnet"] },
  { label: "ASP.NET MVC", terms: ["asp.net mvc", "aspnet mvc"] },
  { label: "Entity Framework", terms: ["entity framework", "entityframework"] },
  { label: "jQuery", terms: ["jquery"] },
  { label: "Bootstrap", terms: ["bootstrap"] },
  { label: "SQL", terms: ["sql", "postgresql", "postgres", "mysql"] },
  { label: "Excel", terms: ["excel"] },
  { label: "Figma", terms: ["figma"] },
  { label: "Git", terms: ["git", "github"] },
  { label: "AWS", terms: ["aws", "amazon web services"] },
  { label: "Docker", terms: ["docker"] },
  { label: "Kubernetes", terms: ["kubernetes"] },
  { label: "Linux", terms: ["linux"] },
  { label: "SAP", terms: ["sap"] },
  { label: "Kundservice", terms: ["kundservice", "customer service", "kundtjänst", "kundsupport"] },
  { label: "Administration", terms: ["administration", "administrativ", "administratör", "administrator"] },
  { label: "Försäljning", terms: ["försäljning", "forsaljning", "sales"] },
  { label: "Redovisning", terms: ["redovisning", "bokföring", "accounting"] },
  { label: "Ekonomi", terms: ["ekonomi", "ekonom"] },
  { label: "Sjuksköterska", terms: ["sjuksköterska", "sjukskoterska"] },
  { label: "Undersköterska", terms: ["undersköterska", "underskoterska"] },
  { label: "Lärare", terms: ["lärare", "larare", "teacher"] },
  { label: "Förskola", terms: ["förskola", "forskola", "förskollärare"] },
  { label: "Lager", terms: ["lagerarbete", "lagerarbetare", "warehouse"] },
  { label: "Truckkort", terms: ["truckkort", "truckförare"] },
  { label: "Körkort", terms: ["körkort", "korkort", "driving licence", "driving license"] },
  { label: "Projektledning", terms: ["projektledning", "project manager", "projektledare"] },
  { label: "UX", terms: ["ux", "user experience"] },
  { label: "UI", terms: ["ui design", "user interface"] },
  { label: "Agile", terms: ["agile", "scrum"] },
  { label: "Testning", terms: ["testning", "qa", "software testing"] },
];

export const TITLE_TERMS: TermGroup[] = [
  { label: "Senior mjukvaruutvecklare", terms: ["senior mjukvaruutvecklare", "senior software developer"] },
  { label: "Mjukvaruutvecklare", terms: ["mjukvaruutvecklare"] },
  { label: "Systemutvecklare", terms: ["systemutvecklare", "software developer", "software engineer"] },
  { label: "Frontend developer", terms: ["frontend developer", "front-end developer", "frontendutvecklare", "frontend engineer"] },
  { label: "Backend developer", terms: ["backend developer", "backendutvecklare", "back-end developer"] },
  { label: "Fullstack developer", terms: ["fullstack", "full-stack", "fullstackutvecklare"] },
  {
    label: ".NET utvecklare",
    terms: [".net developer", "dotnet developer", "net developer", ".net utvecklare"],
  },
  {
    label: "Junior utvecklare",
    terms: ["junior developer", "junior utvecklare", "junior .net", "junior dotnet"],
  },
  { label: "UX designer", terms: ["ux designer", "product designer", "ui designer"] },
  { label: "Sjuksköterska", terms: ["sjuksköterska", "sjukskoterska"] },
  { label: "Undersköterska", terms: ["undersköterska"] },
  { label: "Lärare", terms: ["lärare", "teacher"] },
  { label: "Förskollärare", terms: ["förskollärare", "forskollarare"] },
  { label: "Säljare", terms: ["säljare", "saljare", "salesperson"] },
  { label: "Ekonom", terms: ["ekonom", "redovisningsekonom", "accountant"] },
  { label: "Lagerarbetare", terms: ["lagerarbetare", "warehouse worker"] },
  { label: "Projektledare", terms: ["projektledare", "project manager"] },
  { label: "Kundtjänst", terms: ["kundtjänstmedarbetare", "kundtjanst", "kundservice"] },
  { label: "Administratör", terms: ["administratör", "administrator", "administrativ assistent"] },
  { label: "Receptionist", terms: ["receptionist", "reception"] },
  { label: "Butiksmedarbetare", terms: ["butiksmedarbetare", "butikssäljare", "butiksbiträde"] },
];

export const LANGUAGE_TERMS: TermGroup[] = [
  { label: "Swedish", terms: ["svenska", "swedish"] },
  { label: "English", terms: ["engelska", "english"] },
  { label: "Arabic", terms: ["arabiska", "arabic"] },
  { label: "Finnish", terms: ["finska", "finnish"] },
  { label: "Spanish", terms: ["spanska", "spanish"] },
  { label: "German", terms: ["tyska", "german"] },
];

export const JOB_TYPE_TERMS: { id: string; terms: string[] }[] = [
  { id: "full-time", terms: ["heltid", "full-time", "full time"] },
  { id: "part-time", terms: ["deltid", "part-time", "part time"] },
  { id: "summer", terms: ["sommarjobb", "feriejobb", "summer job"] },
  { id: "regular", terms: ["tillsvidare", "vanlig anställning", "permanent"] },
  { id: "fixed-term", terms: ["tidsbegränsad", "visstid", "fixed-term"] },
  { id: "on-call", terms: ["behovsanställning", "timanställning"] },
];

export function findGroups(text: string, groups: TermGroup[], limit: number): string[] {
  const found: string[] = [];
  for (const group of groups) {
    if (group.terms.some((term) => hasTerm(text, term))) found.push(group.label);
    if (found.length >= limit) break;
  }
  return found;
}

export function hasTerm(text: string, term: string): boolean {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9åäö])${escaped}(?=$|[^a-z0-9åäö])`, "i").test(text);
}
