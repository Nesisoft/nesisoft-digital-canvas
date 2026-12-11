/**
 * Logos for the technologies a project or service names. Names are typed by
 * hand in /admin, so the same tool arrives spelled several ways ("Node.js",
 * "NodeJS", "node"): each entry lists the spellings it answers to, and a
 * name that matches is shown under its usual spelling.
 *
 * The SVGs live in public/tech-logos/, one file per `logo` key, copied
 * unaltered from Devicon (MIT) and, for .NET, Mapbox, Stripe and WebRTC,
 * Simple Icons (CC0) in the brand colour that project lists for each (their
 * own logos are one-colour shapes). The licence texts sit
 * beside them. The logos are their owners' trademarks, shown only to name a
 * technology a project used.
 *
 * A name with no entry ("Mobile Money", "AI APIs", "Paystack") keeps its
 * text and gets a neutral icon instead of a logo. To add one, drop the
 * brand's official SVG into public/tech-logos/ and add a line here.
 */

export interface Tech {
  /** The name to show. */
  name: string;
  /** Path to the logo, or null when there isn't one. */
  logo: string | null;
}

/** [name to show, logo file key, other spellings]. The name itself always matches. */
const CATALOG: [string, string, string[]?][] = [
  // Web
  ["React", "react", ["reactjs"]],
  ["Next.js", "nextjs", ["next"]],
  ["Vue.js", "vue", ["vue", "vue3"]],
  ["Nuxt", "nuxt", ["nuxtjs"]],
  ["Angular", "angular", ["angularjs"]],
  ["Svelte", "svelte", ["sveltekit"]],
  ["Astro", "astro"],
  ["TypeScript", "typescript", ["ts"]],
  ["JavaScript", "javascript", ["js"]],
  ["HTML5", "html5", ["html"]],
  ["CSS3", "css3", ["css"]],
  ["Sass", "sass", ["scss"]],
  ["Tailwind CSS", "tailwindcss", ["tailwind"]],
  ["Bootstrap", "bootstrap"],
  ["Material UI", "materialui", ["mui"]],
  ["jQuery", "jquery"],
  ["Vite", "vite", ["vitejs"]],
  ["webpack", "webpack"],
  ["Redux", "redux", ["reduxtoolkit"]],
  ["Electron", "electron", ["electronjs"]],
  ["Three.js", "threejs", ["three"]],
  ["D3.js", "d3", ["d3"]],
  // Mobile
  ["React Native", "react"],
  ["Flutter", "flutter"],
  ["Dart", "dart"],
  ["Kotlin", "kotlin"],
  ["Swift", "swift"],
  ["SwiftUI", "swift"],
  ["Android", "android"],
  ["iOS", "apple"],
  ["Expo", "expo"],
  ["Ionic", "ionic"],
  // Back end
  ["Node.js", "nodejs", ["node"]],
  ["Express", "express", ["expressjs"]],
  ["NestJS", "nestjs", ["nest"]],
  ["Python", "python"],
  ["Django", "django", ["djangorestframework", "drf"]],
  ["FastAPI", "fastapi"],
  ["Flask", "flask"],
  ["PHP", "php"],
  ["Laravel", "laravel"],
  ["Java", "java"],
  ["Spring Boot", "spring", ["spring"]],
  ["Go", "go", ["golang"]],
  ["C#", "csharp", ["csharp"]],
  [".NET", "dotnet", ["net", "dotnet", "dotnetcore", "aspnet", "aspnetcore"]],
  ["Ruby", "ruby"],
  ["Ruby on Rails", "rails", ["rails", "ror"]],
  ["GraphQL", "graphql"],
  ["Socket.IO", "socketio"],
  // Data
  ["PostgreSQL", "postgresql", ["postgres", "psql"]],
  ["MySQL", "mysql"],
  ["MongoDB", "mongodb", ["mongo"]],
  ["Redis", "redis"],
  ["SQLite", "sqlite", ["sqlite3"]],
  ["Firebase", "firebase"],
  ["Supabase", "supabase"],
  ["Prisma", "prisma"],
  ["Elasticsearch", "elasticsearch"],
  ["RabbitMQ", "rabbitmq"],
  ["Apache Kafka", "kafka", ["kafka"]],
  ["pandas", "pandas"],
  ["Jupyter", "jupyter"],
  ["TensorFlow", "tensorflow"],
  ["PyTorch", "pytorch"],
  // Cloud and tools
  ["AWS", "aws", ["amazonwebservices"]],
  ["Google Cloud", "googlecloud", ["gcp", "googlecloudplatform"]],
  ["Azure", "azure", ["microsoftazure"]],
  ["Docker", "docker"],
  ["Kubernetes", "kubernetes", ["k8s"]],
  ["Vercel", "vercel"],
  ["Netlify", "netlify"],
  ["Heroku", "heroku"],
  ["DigitalOcean", "digitalocean"],
  ["Cloudflare", "cloudflare"],
  ["Nginx", "nginx"],
  ["Linux", "linux"],
  ["Ubuntu", "ubuntu"],
  ["Git", "git"],
  ["GitHub", "github"],
  ["GitHub Actions", "githubactions"],
  ["Grafana", "grafana"],
  ["Jest", "jest"],
  ["Figma", "figma"],
  ["WordPress", "wordpress"],
  // Services
  ["Stripe", "stripe"],
  ["Twilio", "twilio"],
  ["Mapbox", "mapbox"],
  ["WebRTC", "webrtc"],
];

/** Case, spaces, dots, dashes and underscores don't tell technologies apart; "#" and "+" do (C#, C++). */
const key = (name: string) => name.toLowerCase().replace(/[\s._-]/g, "");

const BY_SPELLING = new Map<string, Tech>();
for (const [name, logo, spellings = []] of CATALOG) {
  const tech = { name, logo: `/tech-logos/${logo}.svg` };
  for (const spelling of [name, ...spellings]) BY_SPELLING.set(key(spelling), tech);
}

/** Every logo file the catalog uses, for checking public/tech-logos/ against it. */
export const TECH_LOGO_FILES = [...new Set(CATALOG.map(([, logo]) => logo))];

/** One technology: its usual name and logo, or the name as written and no logo. */
export function techFor(raw: string): Tech {
  const name = raw.trim();
  return BY_SPELLING.get(key(name)) ?? { name, logo: null };
}

/**
 * A list as entered in /admin, ready to show: entries written as
 * "Node.js | Express" become two, blanks go, and the same technology spelled
 * two ways appears once.
 */
export function techList(entries: string[] | undefined): Tech[] {
  const seen = new Set<string>();
  const out: Tech[] = [];
  for (const entry of entries ?? []) {
    for (const part of entry.split("|")) {
      if (!part.trim()) continue;
      const tech = techFor(part);
      const id = key(tech.name);
      if (seen.has(id)) continue;
      seen.add(id);
      out.push(tech);
    }
  }
  return out;
}
