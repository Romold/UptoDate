/*
 * UptoDate — demo dataset
 * ------------------------------------------------------------------
 * EVERY company, founder, investor, job and funding round in this file
 * is FICTIONAL. It was written from scratch for this project so the
 * site has realistic-looking content without copying or misrepresenting
 * real businesses. Any resemblance to real organisations or people is
 * coincidental. Domains use the reserved ".example" TLD (RFC 2606), so
 * none of them point at a real website.
 *
 * To use real data, replace the entries below (keep the same shape) and
 * run `npm run check` (or `node scripts/check.js`) to validate it.
 *
 * Shapes
 *   industries: { slug, short, name, blurb }
 *   cities:     { "City name": "Country" }
 *   investors:  { slug, name, type, city, founded, focus:[industry slugs], blurb, color }
 *   startups:   {
 *     slug, name, tagline, about, industry, tags:[], city, founded, team, color, domain,
 *     featured (optional, true shows a "Featured" badge),
 *     image (optional, path or URL of your own cover image; otherwise one is painted for you),
 *     founders: [[name, role]],
 *     rounds:   [[stage, amountInMillionsUSD, "YYYY-MM-DD", [investorSlugs — first one is the lead]]],
 *     jobs:     [[title, department, location, "Remote" | "Hybrid" | "On-site"]]
 *   }
 * This file is a classic script (not an ES module) on purpose: it keeps
 * the site working when index.html is opened straight from disk.
 */
window.UPTODATE_DATA = {
  updated: "2026-12-08",

  stages: ["Pre-seed", "Seed", "Series A", "Series B", "Series C", "Series D"],

  industries: [
    { slug: "ai", short: "AI", name: "AI & Machine Learning", blurb: "Agents, models and the tooling that keeps them honest." },
    { slug: "devtools", short: "Dev tools", name: "Developer Tools", blurb: "Software that makes shipping software less painful." },
    { slug: "fintech", short: "Fintech", name: "Fintech", blurb: "Payments, lending, treasury and the plumbing underneath." },
    { slug: "health", short: "Health", name: "Health & Bio", blurb: "Care delivery, diagnostics and biomanufacturing." },
    { slug: "climate", short: "Climate", name: "Climate & Energy", blurb: "Storage, grids, carbon and cleaner logistics." },
    { slug: "security", short: "Security", name: "Security", blurb: "Identity, secrets and keeping attackers out." },
    { slug: "hardware", short: "Hardware", name: "Robotics & Hardware", blurb: "Machines that move, build and measure the physical world." },
    { slug: "consumer", short: "Consumer", name: "Consumer", blurb: "Products people choose to use at home and on their phones." },
    { slug: "productivity", short: "Productivity", name: "Work & Productivity", blurb: "Tools for planning, meetings and keeping track of people." },
    { slug: "education", short: "Education", name: "Education", blurb: "Learning, tutoring and fairer routes into work." }
  ],

  cities: {
    "San Francisco": "United States",
    "New York": "United States",
    "Boston": "United States",
    "Austin": "United States",
    "Seattle": "United States",
    "Toronto": "Canada",
    "São Paulo": "Brazil",
    "London": "United Kingdom",
    "Berlin": "Germany",
    "Paris": "France",
    "Amsterdam": "Netherlands",
    "Stockholm": "Sweden",
    "Tel Aviv": "Israel",
    "Lagos": "Nigeria",
    "Bangalore": "India",
    "Singapore": "Singapore",
    "Sydney": "Australia"
  },

  investors: [
    { slug: "launchyard", name: "Launchyard", type: "Accelerator", city: "San Francisco", founded: 2012, focus: ["ai", "devtools", "productivity", "security"], color: "#f97316",
      blurb: "Runs a three-month programme for technical founding teams, writes a small first cheque, and hosts a demo day twice a year." },
    { slug: "northbeam", name: "Northbeam Ventures", type: "VC firm", city: "San Francisco", founded: 2015, focus: ["ai", "devtools", "fintech", "education"], color: "#2563eb",
      blurb: "A generalist seed and Series A investor that likes to be the first institutional money in a company." },
    { slug: "kestrel", name: "Kestrel Capital", type: "VC firm", city: "New York", founded: 2011, focus: ["fintech", "security"], color: "#0f766e",
      blurb: "Backs financial infrastructure: payments, lending rails, treasury and the compliance tooling around them." },
    { slug: "harbor-pine", name: "Harbor & Pine", type: "VC firm", city: "Boston", founded: 2009, focus: ["health"], color: "#be123c",
      blurb: "Health and life-sciences specialists with partners who have run hospitals, labs and biotech plants." },
    { slug: "lowtide", name: "Lowtide Partners", type: "VC firm", city: "London", founded: 2016, focus: ["productivity", "devtools", "fintech", "education"], color: "#0284c7",
      blurb: "A European seed fund that tends to lead early and then follow on through Series A." },
    { slug: "fieldnote", name: "Fieldnote Capital", type: "VC firm", city: "Berlin", founded: 2018, focus: ["devtools"], color: "#7c3aed",
      blurb: "Invests in developer tools and open-source companies, usually alongside the project's first paying customers." },
    { slug: "greenline", name: "Greenline Fund", type: "VC firm", city: "Stockholm", founded: 2017, focus: ["climate", "hardware"], color: "#15803d",
      blurb: "A climate fund that will back hardware and deep-tech teams from first prototype to first factory." },
    { slug: "atlas-forge", name: "Atlas Forge", type: "VC firm", city: "Austin", founded: 2014, focus: ["hardware", "climate"], color: "#b45309",
      blurb: "Focused on robotics and physical products, with an in-house team that helps with manufacturing and supply chains." },
    { slug: "second-sun", name: "Second Sun Ventures", type: "VC firm", city: "Singapore", founded: 2016, focus: ["health", "consumer", "education", "security"], color: "#ca8a04",
      blurb: "Backs founders building for South and Southeast Asia, from pre-seed through Series A." },
    { slug: "parallel-studio", name: "Parallel Studio", type: "VC firm", city: "Paris", founded: 2019, focus: ["ai", "education"], color: "#4338ca",
      blurb: "An applied-AI fund run by former research engineers who still read the papers." },
    { slug: "quiet-room", name: "Quiet Room Capital", type: "VC firm", city: "Toronto", founded: 2017, focus: ["security"], color: "#334155",
      blurb: "A security-only fund whose partners spent their careers in incident response and identity." },
    { slug: "bramble", name: "Bramble Ventures", type: "VC firm", city: "Amsterdam", founded: 2015, focus: ["consumer", "fintech"], color: "#db2777",
      blurb: "Consumer and commerce investors who care more about retention curves than download counts." },
    { slug: "meridian", name: "Meridian Growth", type: "Growth fund", city: "New York", founded: 2008, focus: ["fintech", "health", "climate", "security", "devtools", "hardware"], color: "#1e293b",
      blurb: "Leads and co-leads Series B and later rounds for companies with proven revenue." },
    { slug: "copperleaf", name: "Copperleaf Angels", type: "Angel network", city: "Lagos", founded: 2019, focus: ["fintech", "climate"], color: "#c2410c",
      blurb: "A network of operators and angels writing early cheques into African founders." },
    { slug: "tessellate", name: "Tessellate Capital", type: "VC firm", city: "Seattle", founded: 2013, focus: ["productivity", "devtools", "fintech"], color: "#0e7490",
      blurb: "Backs business software with a bias toward products that spread from team to team inside a company." }
  ],

  startups: [
    {
      slug: "lumenloop", name: "Lumenloop", industry: "ai", city: "San Francisco", founded: 2025, team: 14, color: "#6d4aff", domain: "lumenloop.example", featured: true,
      tagline: "Test harness for teams shipping AI agents",
      about: "Lumenloop replays real user sessions against a new version of an AI agent and flags the conversations where its behaviour changed. Teams wire it into CI so that a prompt tweak or a model swap gets the same scrutiny as a code change.",
      tags: ["Agents", "LLM evaluation", "CI"],
      founders: [["Maya Okafor", "CEO"], ["Theo Lindqvist", "CTO"]],
      rounds: [["Pre-seed", 1.2, "2025-07-14", ["launchyard"]], ["Seed", 6.5, "2026-12-08", ["parallel-studio", "northbeam", "launchyard"]]],
      jobs: [["Founding Engineer", "Engineering", "San Francisco", "On-site"], ["Developer Advocate", "Marketing", "Remote (US)", "Remote"]]
    },
    {
      slug: "quillstack", name: "Quillstack", industry: "devtools", city: "Berlin", founded: 2024, team: 22, color: "#0f9d76", domain: "quillstack.example",
      tagline: "Docs that rewrite themselves when your code changes",
      about: "Quillstack watches a repository for API and configuration changes, then opens pull requests that update the affected documentation pages. Maintainers review the diff like any other change, so docs stop drifting between releases.",
      tags: ["Documentation", "Open source", "Git"],
      founders: [["Lena Hartmann", "CEO"], ["Jonas Weber", "CTO"]],
      rounds: [["Seed", 4, "2025-03-11", ["fieldnote"]], ["Series A", 18, "2026-12-05", ["fieldnote", "lowtide"]]],
      jobs: [["Senior Backend Engineer (Go)", "Engineering", "Berlin", "Hybrid"], ["Product Designer", "Design", "Berlin", "Hybrid"], ["Solutions Engineer", "Sales", "Remote (EU)", "Remote"]]
    },
    {
      slug: "tallyfox", name: "Tallyfox", industry: "fintech", city: "New York", founded: 2023, team: 48, color: "#ff7a1a", domain: "tallyfox.example", featured: true,
      tagline: "Close the books in hours, not weeks",
      about: "Tallyfox automates the month-end close for mid-sized companies: it matches transactions, drafts accruals and prepares reconciliations for an accountant to approve. Finance teams keep their existing ERP and use Tallyfox as the layer that does the repetitive work.",
      tags: ["Accounting", "Automation", "ERP"],
      founders: [["Priya Raman", "CEO"], ["Daniel Ortiz", "CTO"]],
      rounds: [["Seed", 3, "2023-11-02", ["northbeam"]], ["Series A", 15, "2025-02-19", ["kestrel", "northbeam"]], ["Series B", 42, "2026-12-03", ["kestrel", "meridian"]]],
      jobs: [["Staff Software Engineer", "Engineering", "New York", "Hybrid"], ["Account Executive, Mid-Market", "Sales", "New York", "Hybrid"], ["Implementation Lead", "Operations", "Remote (US)", "Remote"]]
    },
    {
      slug: "verdance", name: "Verdance", industry: "climate", city: "Stockholm", founded: 2024, team: 19, color: "#2f8f3a", domain: "verdance.example", featured: true,
      tagline: "Soil carbon, measured from orbit",
      about: "Verdance combines satellite imagery with a small number of field samples to estimate how much carbon a farm's soil is storing. Carbon-credit buyers get numbers they can verify, and farmers get paid for regenerative practices without expensive manual surveys.",
      tags: ["Carbon markets", "Satellite data", "Agriculture"],
      founders: [["Astrid Nyberg", "CEO"], ["Kofi Mensah", "Chief Scientist"]],
      rounds: [["Seed", 3.4, "2024-10-08", ["greenline"]], ["Series A", 22, "2026-12-02", ["greenline", "lowtide"]]],
      jobs: [["Remote Sensing Scientist", "Science", "Stockholm", "Hybrid"], ["Partnerships Manager, Agriculture", "Sales", "Remote (EU)", "Remote"]]
    },
    {
      slug: "pulsewise", name: "Pulsewise", industry: "health", city: "Bangalore", founded: 2023, team: 35, color: "#e5484d", domain: "pulsewise.example",
      tagline: "Remote heart monitoring for rural clinics",
      about: "Pulsewise supplies low-cost ECG patches and a triage dashboard so a single cardiologist can supervise patients across dozens of small clinics. Abnormal rhythms are escalated within minutes instead of waiting for a referral trip to the city.",
      tags: ["Cardiology", "Medical devices", "Telehealth"],
      founders: [["Ananya Iyer", "CEO"], ["Rohan Mehta", "CTO"]],
      rounds: [["Seed", 2.5, "2023-09-21", ["second-sun"]], ["Series A", 14, "2026-12-01", ["second-sun", "harbor-pine"]]],
      jobs: [["Embedded Firmware Engineer", "Engineering", "Bangalore", "On-site"], ["Clinical Operations Manager", "Operations", "Pune", "On-site"]]
    },
    {
      slug: "hushgate", name: "Hushgate", industry: "security", city: "Toronto", founded: 2025, team: 9, color: "#334155", domain: "hushgate.example",
      tagline: "Catch leaked secrets before they're committed",
      about: "Hushgate runs on developers' machines and in pre-commit hooks, blocking API keys, tokens and passwords before they reach version control. When something does slip through, it rotates the exposed key with the provider automatically.",
      tags: ["Secrets management", "DevSecOps"],
      founders: [["Samuel Tremblay", "CEO"], ["Aisha Siddiqui", "CTO"]],
      rounds: [["Pre-seed", 0.8, "2025-05-06", ["launchyard"]], ["Seed", 5, "2026-11-28", ["quiet-room", "launchyard"]]],
      jobs: [["Security Engineer", "Engineering", "Toronto", "Hybrid"]]
    },
    {
      slug: "gripline", name: "Gripline Robotics", industry: "hardware", city: "Austin", founded: 2022, team: 64, color: "#f5a524", domain: "gripline.example", featured: true,
      tagline: "Warehouse picking arms that learn a new item in minutes",
      about: "Gripline builds robotic picking cells for e-commerce warehouses. Instead of months of integration work, operators show the arm a handful of examples of a new product and it starts picking reliably in the same shift.",
      tags: ["Warehouse automation", "Computer vision"],
      founders: [["Marcus Bell", "CEO"], ["Yuki Tanaka", "CTO"]],
      rounds: [["Seed", 5, "2022-08-15", ["atlas-forge"]], ["Series A", 20, "2024-04-02", ["atlas-forge", "northbeam"]], ["Series B", 55, "2026-11-26", ["atlas-forge", "meridian"]]],
      jobs: [["Robotics Software Engineer", "Engineering", "Austin", "On-site"], ["Field Service Technician", "Operations", "Dallas", "On-site"], ["Perception Research Engineer", "Science", "Austin", "On-site"]]
    },
    {
      slug: "nookling", name: "Nookling", industry: "consumer", city: "Amsterdam", founded: 2025, team: 11, color: "#ec4899", domain: "nookling.example",
      tagline: "A shared calendar for families who live apart",
      about: "Nookling keeps grandparents, co-parents and siblings in different cities on the same page, with a calendar, a photo wall and gentle reminders designed for people who don't love apps. Setup takes one invite link, and older relatives can use it entirely by voice.",
      tags: ["Family", "Mobile", "Accessibility"],
      founders: [["Sanne de Vries", "CEO"], ["Omar Haddad", "CTO"]],
      rounds: [["Seed", 3.8, "2026-11-25", ["bramble"]]],
      jobs: [["iOS Engineer", "Engineering", "Amsterdam", "Hybrid"], ["Community Lead", "Marketing", "Amsterdam", "Hybrid"]]
    },
    {
      slug: "orbitask", name: "Orbitask", industry: "productivity", city: "London", founded: 2024, team: 26, color: "#3b82f6", domain: "orbitask.example",
      tagline: "Roadmaps that tell you when they're slipping",
      about: "Orbitask connects to issue trackers and calendars, then forecasts which roadmap commitments are at risk based on how work is actually moving. Product leads get a weekly summary they can forward to leadership without rebuilding slides.",
      tags: ["Product management", "Forecasting"],
      founders: [["Hannah Clarke", "CEO"], ["Ifeanyi Obi", "CTO"]],
      rounds: [["Seed", 3.5, "2024-09-12", ["lowtide"]], ["Series A", 12, "2026-11-24", ["lowtide", "tessellate"]]],
      jobs: [["Senior Full-Stack Engineer", "Engineering", "London", "Hybrid"], ["Product Marketing Manager", "Marketing", "London", "Hybrid"]]
    },
    {
      slug: "chalkbeam", name: "Chalkbeam", industry: "education", city: "São Paulo", founded: 2024, team: 18, color: "#14b8a6", domain: "chalkbeam.example",
      tagline: "An AI maths tutor that shows its working",
      about: "Chalkbeam is a maths tutor for secondary-school students that walks them through problems step by step instead of handing over answers. Teachers can see exactly where each student got stuck and assign targeted practice in Portuguese, Spanish or English.",
      tags: ["K-12", "Tutoring", "Latin America"],
      founders: [["Beatriz Souza", "CEO"], ["Lucas Almeida", "CTO"]],
      rounds: [["Seed", 4.5, "2026-11-21", ["northbeam", "parallel-studio"]]],
      jobs: [["Machine Learning Engineer", "Engineering", "São Paulo", "Hybrid"], ["Curriculum Designer, Mathematics", "Product", "Remote (LatAm)", "Remote"]]
    },
    {
      slug: "ferrous-labs", name: "Ferrous Labs", industry: "climate", city: "Boston", founded: 2021, team: 120, color: "#b45309", domain: "ferrouslabs.example",
      tagline: "Iron-air batteries for multi-day grid storage",
      about: "Ferrous Labs manufactures battery modules that store energy by rusting and un-rusting iron, a cheap and abundant material. Utilities use them to cover multi-day gaps in wind and solar output that lithium-ion is too expensive to fill.",
      tags: ["Energy storage", "Grid", "Manufacturing"],
      founders: [["Rachel Kim", "CEO"], ["Tomás Herrera", "CTO"]],
      rounds: [["Seed", 6, "2021-06-10", ["greenline"]], ["Series A", 25, "2022-11-03", ["greenline", "atlas-forge"]], ["Series B", 48, "2024-07-22", ["greenline", "meridian"]], ["Series C", 90, "2026-11-20", ["meridian", "greenline", "atlas-forge"]]],
      jobs: [["Electrochemist", "Science", "Boston", "On-site"], ["Manufacturing Engineer", "Operations", "Worcester", "On-site"], ["Project Finance Associate", "Operations", "Boston", "Hybrid"]]
    },
    {
      slug: "paysprout", name: "Paysprout", industry: "fintech", city: "Lagos", founded: 2024, team: 30, color: "#16a34a", domain: "paysprout.example",
      tagline: "Payroll and payouts for African small businesses",
      about: "Paysprout lets small businesses in Nigeria, Ghana and Kenya pay staff and suppliers to bank accounts or mobile wallets from one dashboard. It also files local payroll taxes and pension deductions, so owners don't need a separate accountant for payroll.",
      tags: ["Payroll", "Mobile money", "SMB"],
      founders: [["Chiamaka Eze", "CEO"], ["Tunde Bakare", "CTO"]],
      rounds: [["Pre-seed", 1, "2024-03-14", ["copperleaf"]], ["Seed", 4, "2025-04-09", ["copperleaf", "kestrel"]], ["Series A", 16, "2026-11-19", ["kestrel", "copperleaf"]]],
      jobs: [["Backend Engineer, Payments", "Engineering", "Lagos", "Hybrid"], ["Country Manager, Kenya", "Operations", "Nairobi", "On-site"]]
    },
    {
      slug: "tracewell", name: "Tracewell", industry: "devtools", city: "Seattle", founded: 2023, team: 40, color: "#7c3aed", domain: "tracewell.example",
      tagline: "Observability that explains the outage",
      about: "Tracewell correlates logs, traces and recent deploys to produce a plain-language explanation of why a service is degraded, with links to the evidence. On-call engineers start from a likely cause instead of a wall of dashboards.",
      tags: ["Observability", "Incident response"],
      founders: [["Ben Carter", "CEO"], ["Mei Lin", "CTO"]],
      rounds: [["Seed", 5, "2023-05-18", ["tessellate"]], ["Series A", 16, "2024-10-29", ["tessellate", "fieldnote"]], ["Series B", 38, "2026-11-18", ["tessellate", "fieldnote"]]],
      jobs: [["Senior Site Reliability Engineer", "Engineering", "Seattle", "Hybrid"], ["Staff Engineer, Query Engine", "Engineering", "Remote (US)", "Remote"], ["Enterprise Account Executive", "Sales", "New York", "Hybrid"]]
    },
    {
      slug: "medley-health", name: "Medley Health", industry: "health", city: "Boston", founded: 2022, team: 52, color: "#0ea5e9", domain: "medleyhealth.example",
      tagline: "Safer hospital discharges, one medication list at a time",
      about: "Medley Health reconciles a patient's medications across hospital records, pharmacy fills and what the patient reports, then flags conflicts before discharge. Pharmacists review the suggestions inside the tools they already use.",
      tags: ["Hospitals", "Pharmacy", "Interoperability"],
      founders: [["Grace Whitfield", "CEO"], ["Arjun Nair", "CTO"]],
      rounds: [["Seed", 4, "2022-05-26", ["harbor-pine"]], ["Series A", 14, "2023-12-07", ["harbor-pine"]], ["Series B", 30, "2026-11-17", ["harbor-pine", "meridian"]]],
      jobs: [["Clinical Pharmacist", "Science", "Boston", "Hybrid"], ["Integration Engineer (HL7/FHIR)", "Engineering", "Remote (US)", "Remote"]]
    },
    {
      slug: "glyphwork", name: "Glyphwork", industry: "ai", city: "Paris", founded: 2024, team: 21, color: "#4338ca", domain: "glyphwork.example",
      tagline: "Turn scanned contracts into clean, structured data",
      about: "Glyphwork reads scanned and handwritten business documents such as leases, invoices and shipping forms, and extracts the fields a team cares about into a spreadsheet or an API. Low-confidence fields go to a human reviewer, so accuracy is measured rather than assumed.",
      tags: ["Document AI", "OCR", "Back office"],
      founders: [["Camille Laurent", "CEO"], ["Hugo Martin", "CTO"]],
      rounds: [["Seed", 4, "2024-11-20", ["parallel-studio"]], ["Series A", 20, "2026-11-14", ["parallel-studio", "lowtide"]]],
      jobs: [["ML Engineer, Document AI", "Engineering", "Paris", "Hybrid"], ["Customer Success Manager", "Operations", "Paris", "Hybrid"]]
    },
    {
      slug: "rivetry", name: "Rivetry", industry: "hardware", city: "Sydney", founded: 2023, team: 28, color: "#ea580c", domain: "rivetry.example",
      tagline: "Drilling robots for construction sites",
      about: "Rivetry's robot reads building plans and drills anchor holes into ceilings and walls with millimetre accuracy, a job that is slow, dusty and hard on installers' shoulders. Contractors rent the robot per project and follow progress on a tablet.",
      tags: ["Construction", "Robotics"],
      founders: [["Jack Thompson", "CEO"], ["Ngaio Parata", "CTO"]],
      rounds: [["Seed", 4, "2023-08-30", ["atlas-forge"]], ["Series A", 17, "2026-11-13", ["atlas-forge"]]],
      jobs: [["Mechatronics Engineer", "Engineering", "Sydney", "On-site"], ["Site Deployment Specialist", "Operations", "Melbourne", "On-site"]]
    },
    {
      slug: "moonmilk", name: "Moonmilk", industry: "consumer", city: "Tel Aviv", founded: 2024, team: 15, color: "#8b5cf6", domain: "moonmilk.example",
      tagline: "Sleep tracking without anything on your wrist",
      about: "Moonmilk is a bedside device that uses low-power radar to track breathing and movement during sleep, so there is no wearable to charge. The companion app turns the data into one small, specific suggestion each week.",
      tags: ["Sleep", "Consumer hardware", "Wellness"],
      founders: [["Noa Levi", "CEO"], ["Eitan Ben-David", "CTO"]],
      rounds: [["Seed", 6, "2026-11-12", ["bramble", "northbeam"]]],
      jobs: [["Signal Processing Engineer", "Engineering", "Tel Aviv", "On-site"], ["Growth Marketer", "Marketing", "Remote (EU)", "Remote"]]
    },
    {
      slug: "kitebook", name: "Kitebook", industry: "productivity", city: "Toronto", founded: 2025, team: 8, color: "#f43f5e", domain: "kitebook.example",
      tagline: "A CRM for people who hate CRMs",
      about: "Kitebook builds a contact history automatically from email and calendar, so founders and small sales teams can see every relationship without manual data entry. Follow-up reminders appear in the inbox rather than in yet another tab.",
      tags: ["CRM", "Email", "Small teams"],
      founders: [["Olivia Chen", "CEO"], ["Raj Patel", "CTO"]],
      rounds: [["Pre-seed", 1.5, "2026-11-11", ["launchyard"]]],
      jobs: [["Founding Full-Stack Engineer", "Engineering", "Toronto", "Hybrid"]]
    },
    {
      slug: "wardstone", name: "Wardstone", industry: "security", city: "Tel Aviv", founded: 2022, team: 70, color: "#0f766e", domain: "wardstone.example", featured: true,
      tagline: "Find risky identities across every SaaS app",
      about: "Wardstone maps user accounts, permissions and OAuth grants across a company's SaaS tools and highlights the ones an attacker would target first, such as dormant admins or over-scoped integrations. Security teams can revoke access from the same screen.",
      tags: ["Identity", "SaaS security"],
      founders: [["Yael Cohen", "CEO"], ["Amir Shapiro", "CTO"]],
      rounds: [["Seed", 7, "2022-06-14", ["quiet-room"]], ["Series A", 24, "2023-09-05", ["quiet-room", "northbeam"]], ["Series B", 40, "2025-03-27", ["quiet-room", "meridian"]], ["Series C", 65, "2026-11-10", ["meridian", "quiet-room"]]],
      jobs: [["Detection Engineer", "Engineering", "Tel Aviv", "Hybrid"], ["Sales Engineer", "Sales", "New York", "Hybrid"], ["Technical Writer", "Product", "Remote (US)", "Remote"]]
    },
    {
      slug: "fernway", name: "Fernway", industry: "climate", city: "Berlin", founded: 2024, team: 23, color: "#65a30d", domain: "fernway.example",
      tagline: "Route planning built for electric trucks",
      about: "Fernway plans delivery routes around battery range, charger availability and payload, so logistics companies can electrify more of their fleet without missing deliveries. It plugs into the dispatch software operators already run.",
      tags: ["Logistics", "Electric vehicles", "Routing"],
      founders: [["Felix Braun", "CEO"], ["Zeynep Arslan", "CTO"]],
      rounds: [["Seed", 3, "2024-06-20", ["greenline"]], ["Series A", 13, "2026-11-07", ["greenline", "fieldnote"]]],
      jobs: [["Optimisation Engineer", "Engineering", "Berlin", "Hybrid"], ["Fleet Partnerships Lead", "Sales", "Hamburg", "Hybrid"]]
    },
    {
      slug: "cobaltine", name: "Cobaltine", industry: "fintech", city: "San Francisco", founded: 2025, team: 12, color: "#2563eb", domain: "cobaltine.example",
      tagline: "Treasury management for venture-backed startups",
      about: "Cobaltine moves a startup's idle cash between operating accounts, money-market funds and short-term Treasuries according to rules the finance team sets. Founders see runway and yield in one view, and every transfer is logged for auditors.",
      tags: ["Treasury", "Banking", "Startups"],
      founders: [["Ethan Brooks", "CEO"], ["Sofia Russo", "CTO"]],
      rounds: [["Seed", 7, "2026-11-06", ["kestrel", "northbeam"]]],
      jobs: [["Software Engineer, Payments", "Engineering", "San Francisco", "On-site"], ["Head of Compliance", "Operations", "San Francisco", "Hybrid"]]
    },
    {
      slug: "petalbyte", name: "Petalbyte", industry: "education", city: "Singapore", founded: 2024, team: 17, color: "#db2777", domain: "petalbyte.example",
      tagline: "After-school coding clubs with AI teaching assistants",
      about: "Petalbyte gives schools a ready-made coding club curriculum, plus an AI assistant that answers students' questions so one teacher can support a room of thirty. Projects run in the browser, so clubs work on whatever laptops the school already owns.",
      tags: ["Coding education", "Schools"],
      founders: [["Jia Hui Tan", "CEO"], ["Arvind Kumar", "CTO"]],
      rounds: [["Seed", 3.2, "2026-11-05", ["second-sun"]]],
      jobs: [["Frontend Engineer", "Engineering", "Singapore", "Hybrid"], ["School Partnerships Manager", "Sales", "Kuala Lumpur", "Hybrid"]]
    },
    {
      slug: "inkwire", name: "Inkwire", industry: "ai", city: "New York", founded: 2025, team: 20, color: "#0891b2", domain: "inkwire.example",
      tagline: "Voice agents that answer the clinic phone",
      about: "Inkwire answers inbound calls for outpatient clinics, books and reschedules appointments, and hands complex calls to staff along with a short summary. Most clinics connect it to their scheduling system within a day.",
      tags: ["Voice AI", "Healthcare", "Scheduling"],
      founders: [["Zoe Martinez", "CEO"], ["Kwame Asante", "CTO"]],
      rounds: [["Pre-seed", 2, "2025-08-12", ["launchyard"]], ["Series A", 24, "2026-11-04", ["northbeam", "harbor-pine"]]],
      jobs: [["AI Engineer, Voice", "Engineering", "New York", "Hybrid"], ["Implementation Manager", "Operations", "Remote (US)", "Remote"]]
    },
    {
      slug: "brightkeel", name: "Brightkeel", industry: "hardware", city: "Seattle", founded: 2023, team: 27, color: "#0369a1", domain: "brightkeel.example",
      tagline: "Autonomous sailboats that map the ocean",
      about: "Brightkeel builds wind-powered surface drones that stay at sea for months, collecting water temperature, current and acoustic data. Research institutes and offshore wind developers subscribe to the data instead of chartering ships.",
      tags: ["Ocean data", "Autonomy", "Drones"],
      founders: [["Erik Sandvik", "CEO"], ["Leilani Kahale", "CTO"]],
      rounds: [["Seed", 5, "2023-10-17", ["atlas-forge"]], ["Series A", 19, "2026-10-31", ["atlas-forge", "greenline"]]],
      jobs: [["Marine Systems Engineer", "Engineering", "Seattle", "On-site"], ["Data Products Manager", "Product", "Seattle", "Hybrid"]]
    },
    {
      slug: "cellvane", name: "Cellvane", industry: "health", city: "Boston", founded: 2021, team: 85, color: "#c026d3", domain: "cellvane.example",
      tagline: "Automated manufacturing for cell therapies",
      about: "Cellvane builds closed, automated systems that produce personalised cell therapies with fewer manual steps and a lower risk of contamination. Biotech companies use them to move from clinical trials to commercial supply without building a cleanroom from scratch.",
      tags: ["Biotech", "Cell therapy", "Manufacturing"],
      founders: [["Helen Park", "CEO"], ["David Osei", "CSO"]],
      rounds: [["Seed", 8, "2021-04-08", ["harbor-pine"]], ["Series A", 32, "2022-09-15", ["harbor-pine", "northbeam"]], ["Series B", 60, "2024-05-30", ["harbor-pine", "meridian"]], ["Series C", 110, "2026-10-30", ["meridian", "harbor-pine"]]],
      jobs: [["Bioprocess Engineer", "Science", "Boston", "On-site"], ["Quality Assurance Specialist", "Operations", "Cambridge, MA", "On-site"], ["Automation Software Engineer", "Engineering", "Boston", "Hybrid"]]
    },
    {
      slug: "driftcode", name: "Driftcode", industry: "devtools", city: "London", founded: 2024, team: 16, color: "#4f46e5", domain: "driftcode.example",
      tagline: "A full preview environment for every pull request",
      about: "Driftcode spins up a temporary copy of an application, including its database, services and seed data, for each pull request, and tears it down when the branch merges. Reviewers click a link and try the change instead of reading the diff in the abstract.",
      tags: ["CI/CD", "Kubernetes", "Code review"],
      founders: [["Oliver Grant", "CEO"], ["Priyanka Das", "CTO"]],
      rounds: [["Seed", 5.5, "2026-10-29", ["fieldnote", "lowtide"]]],
      jobs: [["Platform Engineer (Kubernetes)", "Engineering", "London", "Hybrid"], ["Developer Relations Engineer", "Marketing", "Remote (EU)", "Remote"]]
    },
    {
      slug: "basketry", name: "Basketry", industry: "consumer", city: "Bangalore", founded: 2025, team: 25, color: "#d97706", domain: "basketry.example",
      tagline: "Group grocery orders for apartment buildings",
      about: "Basketry pools grocery orders from neighbours in the same building into one scheduled delivery, which lowers prices and cuts the number of delivery trips. Residents order from a shared list, and the building association earns a small rebate.",
      tags: ["Grocery", "Marketplaces", "Community"],
      founders: [["Kavya Reddy", "CEO"], ["Siddharth Rao", "CTO"]],
      rounds: [["Seed", 4, "2026-10-28", ["second-sun"]]],
      jobs: [["Android Engineer", "Engineering", "Bangalore", "On-site"], ["City Launch Manager", "Operations", "Hyderabad", "On-site"]]
    },
    {
      slug: "furrow", name: "Furrow Analytics", industry: "climate", city: "Lagos", founded: 2024, team: 14, color: "#4d7c0f", domain: "furrow.example",
      tagline: "Yield forecasts for smallholder farms",
      about: "Furrow combines weather data, satellite imagery and simple SMS check-ins from farmers to forecast harvests on smallholder plots. Seed suppliers and lenders use the forecasts to offer credit at planting time, when farmers need it most.",
      tags: ["Agriculture", "Forecasting", "Africa"],
      founders: [["Adaeze Nwosu", "CEO"], ["Kwabena Boateng", "CTO"]],
      rounds: [["Seed", 3.5, "2026-10-24", ["copperleaf", "greenline"]]],
      jobs: [["Data Scientist", "Science", "Lagos", "Hybrid"], ["Field Operations Lead", "Operations", "Kaduna", "On-site"]]
    },
    {
      slug: "cinderly", name: "Cinderly", industry: "productivity", city: "Austin", founded: 2025, team: 10, color: "#f97316", domain: "cinderly.example",
      tagline: "Meeting notes that turn into tickets",
      about: "Cinderly listens to team meetings, writes concise notes and drafts follow-up tasks straight into the team's issue tracker with an owner and a due date. Nothing is filed until someone approves it, so the tracker stays tidy.",
      tags: ["Meetings", "AI assistants", "Project management"],
      founders: [["Megan Foster", "CEO"], ["Diego Navarro", "CTO"]],
      rounds: [["Pre-seed", 2, "2026-10-23", ["launchyard", "tessellate"]]],
      jobs: [["Founding Engineer", "Engineering", "Austin", "Hybrid"]]
    },
    {
      slug: "vaultlet", name: "Vaultlet", industry: "security", city: "Singapore", founded: 2023, team: 33, color: "#1e40af", domain: "vaultlet.example",
      tagline: "Passkey infrastructure for banks",
      about: "Vaultlet lets banks replace passwords and SMS codes with passkeys across web and mobile banking, including the messy account-recovery and new-device cases. Its SDK is designed around regional regulators' authentication guidelines.",
      tags: ["Authentication", "Banking", "Passkeys"],
      founders: [["Wei Jie Lim", "CEO"], ["Nadia Rahman", "CTO"]],
      rounds: [["Seed", 4, "2023-07-11", ["second-sun"]], ["Series A", 19, "2026-10-22", ["quiet-room", "second-sun", "kestrel"]]],
      jobs: [["Identity Engineer", "Engineering", "Singapore", "Hybrid"], ["Solutions Architect", "Sales", "Jakarta", "Hybrid"]]
    },
    {
      slug: "marrow-ai", name: "Marrow AI", industry: "ai", city: "Paris", founded: 2024, team: 29, color: "#9f1239", domain: "marrow.example",
      tagline: "Small models, fine-tuned to run on device",
      about: "Marrow AI helps product teams distil large language models into compact versions that run on phones and laptops, keeping user data on the device and cutting inference costs. Its tooling covers data curation, fine-tuning and on-device benchmarking.",
      tags: ["On-device AI", "LLMs", "Privacy"],
      founders: [["Inès Moreau", "CEO"], ["Mathieu Girard", "CTO"]],
      rounds: [["Seed", 6, "2024-12-03", ["parallel-studio"]], ["Series A", 28, "2026-10-21", ["parallel-studio", "northbeam"]]],
      jobs: [["Research Engineer, Model Compression", "Science", "Paris", "Hybrid"], ["Developer Experience Engineer", "Engineering", "Remote (EU)", "Remote"], ["Partnerships Lead", "Sales", "London", "Hybrid"]]
    },
    {
      slug: "quayside", name: "Quayside", industry: "fintech", city: "Amsterdam", founded: 2024, team: 22, color: "#0d9488", domain: "quayside.example",
      tagline: "Get paid across borders without the fees",
      about: "Quayside gives freelancers local bank details in several currencies, sends invoices that clients can pay like a domestic transfer, and converts the money at the mid-market rate. VAT and invoice numbering are handled automatically for each country.",
      tags: ["Freelancers", "Payments", "FX"],
      founders: [["Daan Visser", "CEO"], ["Elif Yilmaz", "CTO"]],
      rounds: [["Seed", 6, "2026-10-17", ["bramble", "lowtide"]]],
      jobs: [["Backend Engineer (Kotlin)", "Engineering", "Amsterdam", "Hybrid"], ["Compliance Analyst", "Operations", "Amsterdam", "Hybrid"]]
    },
    {
      slug: "mealcraft", name: "Mealcraft", industry: "consumer", city: "New York", founded: 2025, team: 9, color: "#ca8a04", domain: "mealcraft.example",
      tagline: "Weekly meal plans built from what's in your fridge",
      about: "Mealcraft builds a week of recipes around the ingredients a household already has, then fills the gaps with a short shopping list. It learns from what people actually cook and quietly reduces how much food gets thrown away.",
      tags: ["Food", "Sustainability", "Mobile"],
      founders: [["Hannah Goldberg", "CEO"], ["Malik Johnson", "CTO"]],
      rounds: [["Pre-seed", 1.8, "2026-10-16", ["bramble"]]],
      jobs: [["Mobile Engineer (React Native)", "Engineering", "New York", "Hybrid"]]
    },
    {
      slug: "loomwell", name: "Loomwell", industry: "education", city: "London", founded: 2023, team: 31, color: "#7e22ce", domain: "loomwell.example",
      tagline: "Skills-based hiring for apprenticeships",
      about: "Loomwell replaces CV screening for apprenticeship programmes with short, practical tasks that show what a candidate can actually do. Employers fill places faster and hire more people from non-traditional backgrounds.",
      tags: ["Hiring", "Apprenticeships", "Assessments"],
      founders: [["Amara Johnson", "CEO"], ["Callum Reid", "CTO"]],
      rounds: [["Seed", 3, "2023-06-27", ["lowtide"]], ["Series A", 11, "2026-10-15", ["lowtide", "tessellate"]]],
      jobs: [["Product Manager, Assessments", "Product", "London", "Hybrid"], ["Employer Success Manager", "Sales", "Manchester", "Hybrid"]]
    },
    {
      slug: "coilspring", name: "Coilspring", industry: "hardware", city: "Berlin", founded: 2022, team: 44, color: "#dc2626", domain: "coilspring.example",
      tagline: "Modular drivetrains for e-bike makers",
      about: "Coilspring supplies motor, battery and controller modules that bike brands can combine into their own electric models without designing a power system from scratch. Riders get parts that can be repaired and upgraded instead of replaced.",
      tags: ["Mobility", "E-bikes", "Hardware platforms"],
      founders: [["Katrin Vogel", "CEO"], ["Mateo Silva", "CTO"]],
      rounds: [["Seed", 5, "2022-10-12", ["atlas-forge"]], ["Series A", 14, "2024-02-28", ["atlas-forge", "greenline"]], ["Series B", 27, "2026-10-14", ["atlas-forge", "greenline"]]],
      jobs: [["Power Electronics Engineer", "Engineering", "Berlin", "On-site"], ["Supply Chain Manager", "Operations", "Berlin", "On-site"]]
    },
    {
      slug: "stackrun", name: "Stackrun", industry: "devtools", city: "San Francisco", founded: 2023, team: 38, color: "#059669", domain: "stackrun.example",
      tagline: "CI that only reruns what changed",
      about: "Stackrun analyses a codebase's dependency graph to work out which tests and builds a change can actually affect, then runs only those, in parallel. Teams with large monorepos typically see their pipelines finish several times faster.",
      tags: ["CI/CD", "Monorepos", "Build systems"],
      founders: [["Nathan Wu", "CEO"], ["Clara Jensen", "CTO"]],
      rounds: [["Seed", 4.5, "2023-04-13", ["launchyard", "northbeam"]], ["Series A", 15, "2024-08-07", ["northbeam", "fieldnote"]], ["Series B", 45, "2026-10-10", ["meridian", "northbeam", "fieldnote"]]],
      jobs: [["Build Systems Engineer", "Engineering", "San Francisco", "Hybrid"], ["Senior Product Designer", "Design", "Remote (US)", "Remote"], ["Customer Engineer", "Sales", "San Francisco", "Hybrid"]]
    },
    {
      slug: "halcyon-dx", name: "Halcyon Dx", industry: "health", city: "Toronto", founded: 2024, team: 26, color: "#06b6d4", domain: "halcyondx.example",
      tagline: "At-home blood tests with same-day results",
      about: "Halcyon Dx mails out a small, nearly painless collection device and picks the sample up the same morning for analysis at a partner lab. Results come back with a clinician's notes, and patients can share them with their own doctor in one tap.",
      tags: ["Diagnostics", "At-home care"],
      founders: [["Isabelle Roy", "CEO"], ["Kenji Watanabe", "CTO"]],
      rounds: [["Seed", 4, "2024-09-25", ["harbor-pine"]], ["Series A", 21, "2026-10-09", ["harbor-pine", "northbeam"]]],
      jobs: [["Lab Operations Manager", "Operations", "Toronto", "On-site"], ["Full-Stack Engineer", "Engineering", "Toronto", "Hybrid"]]
    },
    {
      slug: "gridlark", name: "Gridlark", industry: "climate", city: "Sydney", founded: 2023, team: 41, color: "#4d9a12", domain: "gridlark.example",
      tagline: "Turning home batteries into a power plant",
      about: "Gridlark coordinates thousands of household batteries so they can sell power back to the grid together during peak demand. Homeowners earn credits on their bill, and network operators get flexible capacity without building new infrastructure.",
      tags: ["Virtual power plants", "Energy", "Home batteries"],
      founders: [["Chloe Nguyen", "CEO"], ["Liam O'Connor", "CTO"]],
      rounds: [["Seed", 5, "2023-03-09", ["greenline"]], ["Series A", 15, "2024-06-18", ["greenline", "atlas-forge"]], ["Series B", 36, "2026-10-08", ["greenline", "meridian"]]],
      jobs: [["Energy Markets Analyst", "Operations", "Sydney", "Hybrid"], ["Embedded Software Engineer", "Engineering", "Melbourne", "Hybrid"]]
    },
    {
      slug: "clerkly", name: "Clerkly", industry: "ai", city: "Austin", founded: 2025, team: 13, color: "#6366f1", domain: "clerkly.example",
      tagline: "An AI paralegal for small law firms",
      about: "Clerkly drafts routine documents, summarises discovery and keeps track of filing deadlines for law firms with fewer than twenty lawyers. Every draft cites the source documents it relied on, so attorneys can check the work quickly.",
      tags: ["Legal tech", "Document drafting"],
      founders: [["Jordan Hayes", "CEO"], ["Ana Lucía Torres", "CTO"]],
      rounds: [["Pre-seed", 1.5, "2025-09-03", ["launchyard"]], ["Seed", 8, "2026-10-07", ["northbeam", "launchyard"]]],
      jobs: [["Applied AI Engineer", "Engineering", "Austin", "Hybrid"], ["Legal Product Specialist", "Product", "Remote (US)", "Remote"]]
    },
    {
      slug: "keystrand", name: "Keystrand", industry: "fintech", city: "Seattle", founded: 2020, team: 180, color: "#0f3d5e", domain: "keystrand.example", featured: true,
      tagline: "Lending infrastructure for community banks and credit unions",
      about: "Keystrand gives community banks and credit unions a modern platform for loan origination and servicing, so they can offer instant decisions and digital applications that compete with large lenders. It replaces decades-old core-banking add-ons with a single API.",
      tags: ["Lending", "Banking infrastructure"],
      founders: [["Michael Harper", "CEO"], ["Lucía Fernández", "CTO"]],
      rounds: [["Seed", 6, "2020-05-19", ["tessellate"]], ["Series A", 22, "2021-08-24", ["tessellate", "kestrel"]], ["Series B", 50, "2023-01-31", ["kestrel", "meridian"]], ["Series C", 80, "2024-09-10", ["meridian", "kestrel"]], ["Series D", 140, "2026-10-03", ["meridian", "kestrel", "tessellate"]]],
      jobs: [["Staff Backend Engineer", "Engineering", "Seattle", "Hybrid"], ["Risk Modelling Lead", "Science", "Remote (US)", "Remote"], ["Regional Sales Director", "Sales", "Chicago", "Hybrid"]]
    }
  ]
};
