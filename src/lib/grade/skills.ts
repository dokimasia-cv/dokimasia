/**
 * @file src/lib/grade/skills.ts
 * @desc Built-in skill dictionary with names, aliases, kind, domain and release year, plus

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { escapeRegExp } from "@/lib/utils/regex";

// Small built-in skill dictionary. Format per row:
// name | aliases (comma) | kind | domain | first release year (optional)
const RAW = `
JavaScript|js,es6,ecmascript|hard|lang|1995
TypeScript|ts|hard|lang|2012
Python|py|hard|lang|1991
Java||hard|lang|1995
Kotlin||hard|lang|2011
Go|golang|hard|lang|2009
Rust||hard|lang|2010
C||hard|lang|1972
C++|cpp|hard|lang|1985
C#|csharp|hard|lang|2000
Ruby||hard|lang|1995
PHP||hard|lang|1995
Swift||hard|mobile|2014
Scala||hard|lang|2004
Elixir||hard|lang|2012
Haskell||hard|lang|1990
Lua||hard|lang|1993
Dart||hard|mobile|2011
SQL||hard|data|1974
HTML|html5|hard|frontend|1993
CSS|css3|hard|frontend|1996
Bash|shell,zsh|hard|devops|1989
React|react.js,reactjs|hard|frontend|2013
Next.js|nextjs,next|hard|frontend|2016
Vue|vue.js,vuejs|hard|frontend|2014
Nuxt|nuxt.js|hard|frontend|2016
Angular|angularjs|hard|frontend|2010
Svelte|sveltekit|hard|frontend|2016
SolidJS|solid.js,solid js|hard|frontend|2018
Astro||hard|frontend|2021
Remix||hard|frontend|2021
Tailwind CSS|tailwind,tailwindcss|hard|frontend|2017
Sass|scss|hard|frontend|2006
Redux||hard|frontend|2015
jQuery||hard|frontend|2006
Vite||hard|frontend|2020
Webpack||hard|frontend|2012
Three.js|threejs|hard|frontend|2010
Node.js|node,nodejs|hard|backend|2009
Bun||hard|backend|2022
Deno||hard|backend|2018
Express|express.js,expressjs|hard|backend|2010
Fastify||hard|backend|2016
NestJS|nest.js|hard|backend|2017
Hono||hard|backend|2021
Django||hard|backend|2005
Flask||hard|backend|2010
FastAPI||hard|backend|2018
Rails|ruby on rails,ror|hard|backend|2004
Laravel||hard|backend|2011
Spring|spring boot,springboot|hard|backend|2002
.NET|dotnet,asp.net|hard|backend|2002
GraphQL||hard|backend|2015
REST|rest api,restful|hard|backend|2000
gRPC|grpc / protobuf,protobuf|hard|backend|2016
tRPC||hard|backend|2020
WebSockets|websocket|hard|backend|2011
Netty||hard|backend|2004
PostgreSQL|postgres,psql|hard|data|1996
MySQL||hard|data|1995
SQLite||hard|data|2000
MongoDB|mongo,mongoose|hard|data|2009
Redis||hard|data|2009
Elasticsearch|elastic|hard|data|2010
DynamoDB||hard|data|2012
Cassandra||hard|data|2008
Supabase||hard|data|2020
Firebase||hard|data|2011
Prisma||hard|data|2019
Drizzle||hard|data|2022
Kafka||hard|data|2011
RabbitMQ||hard|data|2007
Spark|apache spark,pyspark|hard|data|2014
Airflow||hard|data|2015
Snowflake||hard|data|2014
dbt||hard|data|2016
Pandas||hard|data|2008
NumPy||hard|data|2006
Tableau||hard|data|2003
Power BI|powerbi|hard|data|2015
Excel||hard|business|1985
Docker||hard|devops|2013
Kubernetes|k8s|hard|devops|2014
Terraform||hard|devops|2014
Ansible||hard|devops|2012
Helm||hard|devops|2016
Nginx||hard|devops|2004
Linux||hard|devops|1991
Git||hard|devops|2005
GitHub Actions||hard|devops|2019
GitLab CI||hard|devops|2012
Jenkins||hard|devops|2011
TeamCity||hard|devops|2006
CircleCI||hard|devops|2011
Coolify||hard|devops|2021
Prometheus||hard|devops|2012
Grafana||hard|devops|2014
WireGuard||hard|devops|2016
Let's Encrypt|letsencrypt|hard|devops|2015
npm||hard|devops|2010
Gradle||hard|lang|2007
Maven||hard|lang|2004
AWS|amazon web services,ec2,s3,lambda|hard|cloud|2006
GCP|google cloud|hard|cloud|2008
Azure||hard|cloud|2010
Cloudflare|cloudflare workers,workers|hard|cloud|2010
Vercel||hard|cloud|2015
Netlify||hard|cloud|2014
DigitalOcean||hard|cloud|2011
Heroku||hard|cloud|2007
Oracle Cloud|oci|hard|cloud|2016
Fly.io|fly|hard|cloud|2017
React Native||hard|mobile|2015
Flutter||hard|mobile|2017
SwiftUI||hard|mobile|2019
Android||hard|mobile|2008
iOS||hard|mobile|2007
Tauri|tauri 2|hard|systems|2022
Electron||hard|systems|2013
GraalVM||hard|systems|2019
JNI|jni / native|hard|systems|1997
WebAssembly|wasm|hard|systems|2017
TensorFlow||hard|ml|2015
PyTorch||hard|ml|2016
scikit-learn|sklearn|hard|ml|2007
Keras||hard|ml|2015
Hugging Face|huggingface,transformers|hard|ml|2016
LangChain||hard|ml|2022
OpenAI API|openai|hard|ml|2020
Anthropic API|claude api,anthropic sdk|hard|ml|2023
LLMs|llm,large language models|hard|ml|2018
Machine Learning|ml|hard|ml|1959
Deep Learning||hard|ml|2006
Computer Vision|opencv|hard|ml|1966
NLP|natural language processing|hard|ml|1950
Claude Code||hard|ai-tools|2025
Claude||hard|ai-tools|2023
GitHub Copilot|copilot|hard|ai-tools|2021
Cursor||hard|ai-tools|2023
OpenAI Codex|codex|hard|ai-tools|2021
Cloudflare Workers AI|workers ai|hard|ai-tools|2023
Stripe||hard|backend|2011
OAuth|oauth2|hard|security|2007
Penetration Testing|pentesting,pentest|hard|security|1970
OSINT||hard|security|1990
Reverse Engineering||hard|security|1980
Burp Suite||hard|security|2003
Wireshark||hard|security|1998
Metasploit||hard|security|2003
Cryptography|crypto|hard|security|1970
Obfuscation||hard|security|1990
Unity||hard|game|2005
Unreal Engine|unreal|hard|game|1998
Godot||hard|game|2014
Roblox|luau|hard|game|2006
Figma||hard|design|2016
Photoshop||hard|design|1990
Illustrator||hard|design|1987
Blender||hard|design|1994
SAP||hard|enterprise|1972
Salesforce||hard|enterprise|1999
COBOL||hard|enterprise|1959
Jira||hard|business|2002
VS Code|vscode,visual studio code|hard|tooling|2015
Visual Studio||hard|tooling|1997
IntelliJ|intellij idea|hard|tooling|2001
PyCharm||hard|tooling|2010
Eclipse||hard|tooling|2001
Xcode||hard|tooling|2003
Vim|neovim|hard|tooling|1991
Postman||hard|tooling|2014
Jupyter|jupyter notebook|hard|tooling|2014
WordPress||hard|frontend|2003
Material-UI|mui,material ui|hard|frontend|2014
Travis CI|travisci|hard|devops|2011
Matplotlib||hard|data|2003
Vitest||hard|testing|2021
Jest||hard|testing|2014
JUnit|junit 5|hard|testing|1997
Playwright||hard|testing|2020
Cypress||hard|testing|2017
Selenium||hard|testing|2004
Communication|communication skills|soft|soft
Teamwork|team player,collaboration|soft|soft
Leadership||soft|soft
Problem Solving|problem-solving|soft|soft
Time Management||soft|soft
Adaptability|flexibility|soft|soft
Critical Thinking||soft|soft
Creativity||soft|soft
Attention to Detail|detail-oriented|soft|soft
Work Ethic|hard-working,hardworking|soft|soft
Self-Motivated|self-starter,motivated|soft|soft
Organization|organized|soft|soft
Customer Service||soft|soft
Public Speaking||soft|soft
Mentoring|mentorship|soft|soft
Project Management||soft|soft
`;

export type SkillDef = {
  name: string;
  aliases: string[];
  kind: "hard" | "soft";
  domain: string;
  since?: number;
};

export const SKILLS: SkillDef[] = RAW.trim()
  .split("\n")
  .map((row) => {
    const [name, aliases, kind, domain, since] = row.split("|");
    return {
      name,
      aliases: aliases ? aliases.split(",") : [],
      kind: kind as SkillDef["kind"],
      domain,
      since: since ? Number(since) : undefined,
    };
  });

export const AMBIGUOUS = new Set([
  "spring",
  "express",
  "swift",
  "rust",
  "excel",
  "helm",
  "remix",
  "solid",
  "astro",
  "next",
  "node",
  "react",
  "vue",
  "cursor",
  "claude",
  "workers",
  "mongo",
  "elastic",
  "fly",
  "crypto",
  "unity",
  "communication",
  "leadership",
  "creativity",
  "organization",
]);

// Infra and tooling people list but rarely describe in bullets.
export const TOOLING_DOMAINS = new Set(["devops", "ai-tools", "testing", "tooling"]);
// Domains everyone touches; they do not make a skill list scattered.
export const UNIVERSAL_DOMAINS = new Set([
  "lang",
  "devops",
  "testing",
  "ai-tools",
  "cloud",
  "tooling",
]);

const INDEX = new Map<string, SkillDef>();
for (const s of SKILLS) for (const k of [s.name, ...s.aliases]) INDEX.set(k.toLowerCase(), s);

/**
 * Look a term up in the skill dictionary by name or alias, ignoring case, a bracketed note or
 * a trailing version number.
 * @param term - skill as written
 * @returns the dictionary entry, or undefined
 */
export const findSkill = (term: string): SkillDef | undefined => {
  const t = term.toLowerCase().trim();
  return (
    INDEX.get(t) ?? INDEX.get(t.replace(/\s*\(.*\)$/, "")) ?? INDEX.get(t.replace(/\s+\d+$/, ""))
  );
};

/**
 * Tell whether any name or alias of a skill, or the raw term itself, appears in text. A term
 * like "HTML / CSS" or "SQL (Postgres)" matches on any of its pieces.
 * @param text - text to search
 * @param term - skill term
 * @returns true when the skill is mentioned
 */
export const mentions = (text: string, term: string): boolean => {
  const def = findSkill(term);
  // "HTML / CSS" or "JVM bytecode (ASM)": any piece counts.
  const pieces = term
    .split(/\s*\/\s*|\s*\(|\)/)
    .map((p) => p.trim())
    .filter((p) => p.length > 1);
  // "SQL (Postgres)": the dictionary entry and the bracketed piece both count.
  const words = def
    ? [
        def.name,
        ...def.aliases,
        ...pieces.flatMap((p) => {
          const d = findSkill(p);
          return d ? [d.name, ...d.aliases] : [];
        }),
      ]
    : pieces;
  return words.some((w) => {
    // Short or everyday words ("Go", "C", "Spring", "Excel") must match case.
    const strict = w.length <= 3 || AMBIGUOUS.has(w.toLowerCase());
    const forms = strict ? [...new Set([w, w.toUpperCase()])] : [w];
    return forms.some((f) =>
      new RegExp(`(?<![\\w+#])${escapeRegExp(f)}(?![\\w+#])`, strict ? "" : "i").test(text),
    );
  });
};

// A skill the listing asks for can be partly shown by a close relative. The factor
// multiplies the relative's own credit. Only real overlap: Bun runs most Node.js code;
// calling a model API is building with LLMs; using an AI coding tool is not, so it earns little.
export const RELATED: Record<string, [string, number][]> = {
  "Node.js": [
    ["Bun", 0.8],
    ["Deno", 0.6],
  ],
  LLMs: [
    ["OpenAI API", 1],
    ["Anthropic API", 1],
    ["LangChain", 1],
    ["Hugging Face", 0.8],
    ["Claude Code", 0.3],
    ["GitHub Copilot", 0.3],
    ["Cursor", 0.3],
    ["OpenAI Codex", 0.3],
  ],
  "Machine Learning": [
    ["PyTorch", 1],
    ["TensorFlow", 1],
    ["scikit-learn", 1],
    ["Keras", 1],
  ],
  Deno: [
    ["Node.js", 0.6],
    ["Bun", 0.6],
  ],
};

/**
 * Whether text names a skill or a close relative that stands in for it ("Bun" for
 * Node.js). Every feature that asks "does this text cover skill X" goes through here,
 * so related skills count the same everywhere.
 */
export const covers = (text: string, skill: string): { hit: boolean; via?: string } => {
  if (mentions(text, skill)) return { hit: true };
  const via = (RELATED[skill] ?? []).find(([other]) => mentions(text, other))?.[0];
  return via ? { hit: true, via } : { hit: false };
};
