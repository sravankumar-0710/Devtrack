// ─── Career Campaign — 15-level progression toward "Job" ──────────────────────
export const CAREER_LEVELS = [
  "Level 1 · Programming Foundations",
  "Level 2 · Frontend",
  "Level 3 · Backend",
  "Level 4 · Databases",
  "Level 5 · Python",
  "Level 6 · DSA",
  "Level 7 · AI",
  "Level 8 · Machine Learning",
  "Level 9 · Deep Learning",
  "Level 10 · LLMs",
  "Level 11 · Cloud",
  "Level 12 · DevOps",
  "Level 13 · Interview Prep",
  "Level 14 · Placement",
  "Level 15 · Job",
];

// ─── Initial Learning track ─────────────────────────────────────────────────────
export const INITIAL_LEARNING = [
  "CS50",
  "HTML",
  "CSS",
  "JavaScript",
  "React",
  "Backend",
  "Databases",
  "Python",
  "DSA",
  "AI",
];

// ─── Certification Roadmap presets ─────────────────────────────────────────────
export const CERT_ROADMAP_PRESET = [
  "CS50",
  "Google AI Essentials",
  "IBM SkillsBuild",
  "Cisco Networking Academy",
  "Microsoft Learn",
  "Oracle Academy",
];

// ─── Dashboard quotes ───────────────────────────────────────────────────────────
export const QUOTES = [
  "Consistency beats intensity.",
  "Motivation gets you started. Discipline keeps you going.",
  "Small daily progress compounds into massive results.",
  "Show up even when you don't feel like it.",
  "One percent better every day.",
];

// ─── Field schemas for each Project Consistency database ──────────────────────
export const CERTIFICATION_FIELDS = [
  { key: "certificate", label: "Certificate", type: "text" },
  { key: "provider",    label: "Provider",    type: "text" },
  { key: "status",      label: "Status",      type: "select", options: ["Not Started", "In Progress", "Completed"] },
  { key: "startDate",   label: "Start Date",  type: "date" },
  { key: "endDate",     label: "End Date",    type: "date" },
  { key: "credential",  label: "Credential",  type: "text" },
];

export const RESOURCE_FIELDS = [
  { key: "resource", label: "Resource", type: "text" },
  { key: "type",     label: "Type",     type: "select", options: ["Course", "Video", "Book", "Article", "Docs", "Repo"] },
  { key: "link",     label: "Link",     type: "text" },
  { key: "status",   label: "Status",   type: "select", options: ["To Start", "In Progress", "Done"] },
];

export const NOTE_FIELDS = [
  { key: "title",   label: "Title",   type: "text" },
  { key: "subject", label: "Subject", type: "text" },
  { key: "tags",    label: "Tags (comma separated)", type: "text" },
  { key: "content", label: "Content", type: "textarea" },
];

export const ROADMAP_FIELDS = [
  { key: "item",     label: "Item",     type: "text" },
  { key: "stage",    label: "Stage",    type: "select", options: CAREER_LEVELS },
  { key: "status",   label: "Status",   type: "select", options: ["Not Started", "In Progress", "Completed"] },
  { key: "progress", label: "Progress", type: "progress" },
];

export const PLACEMENT_FIELDS = [
  { key: "task",     label: "Task",     type: "text" },
  { key: "category", label: "Category", type: "select", options: ["LeetCode", "Resume", "Portfolio", "Interview Prep", "Applications", "GitHub"] },
  { key: "status",   label: "Status",   type: "select", options: ["Not Started", "In Progress", "Completed"] },
  { key: "deadline", label: "Deadline", type: "date" },
];

// ─── Projects database — 💻 Projects ────────────────────────────────────────
export const DEV_PROJECT_FIELDS = [
  { key: "project",    label: "Project",    type: "text" },
  { key: "status",     label: "Status",     type: "select", options: ["Idea", "Not Started", "In Progress", "Completed"] },
  { key: "difficulty", label: "Difficulty", type: "select", options: ["Beginner", "Intermediate", "Advanced"] },
  { key: "techStack",  label: "Tech Stack", type: "text" },
  { key: "startDate",  label: "Start Date", type: "date" },
  { key: "endDate",    label: "End Date",   type: "date" },
  { key: "progress",   label: "Progress",   type: "progress" },
  { key: "github",     label: "GitHub",     type: "text" },
];
