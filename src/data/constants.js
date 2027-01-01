export const PRESET_CATEGORIES = [
  { id: "study",    name: "Study",            color: "#6EE7B7", icon: "BookOpen" },
  { id: "coding",   name: "Coding",           color: "#93C5FD", icon: "Code2"   },
  { id: "project",  name: "Project Building", color: "#FCA5A5", icon: "Hammer"  },
  { id: "reading",  name: "Reading",          color: "#FCD34D", icon: "FileText"},
  { id: "dsa",      name: "DSA",              color: "#C4B5FD", icon: "Zap"     },
  { id: "exercise", name: "Exercise",         color: "#6EE7F7", icon: "Coffee"  },
];

export const PRESET_PROJECTS = [
  { id: "p1", name: "SecureVault",   color: "#F472B6" },
  { id: "p2", name: "Portfolio Site", color: "#34D399" },
];

export const PROJECT_COLORS = [
  "#6EE7B7", "#93C5FD", "#C4B5FD", "#FCD34D", "#FB923C", "#F472B6", "#34D399", "#FCA5A5",
];

export const DEFAULT_GOALS = {
  daily:   5 * 3600,   // 5 hours in seconds
  weekly:  30 * 3600,  // 30 hours in seconds
};

export const POMODORO_SETTINGS = {
  work:       25 * 60,
  shortBreak:  5 * 60,
  longBreak:  15 * 60,
};

export const DAYS   = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

export const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "timer",     label: "Timer"     },
  { id: "reports",   label: "Reports"   },
  { id: "settings",  label: "Settings"  },
];

export const CONSISTENCY_NAV_ITEMS = [
  { id: "today",             label: "Today"                },
  { id: "allDays",           label: "All Days"             },
  { id: "roadmap",           label: "Roadmap"              },
  { id: "projects",          label: "Projects"             },
  { id: "certifications",    label: "Certifications"       },
  { id: "placement",         label: "Placement"            },
  { id: "syllabusResources", label: "Resources (Syllabus)" },
  { id: "resources",         label: "Resources & Links"    },
  { id: "notes",             label: "Notes"                },
  { id: "statistics",        label: "Statistics"           },
];

// Hash routing slugs (#dashboard, #today, #all-days, ...)
export const VIEW_SLUGS = {
  dashboard:         "dashboard",
  today:             "today",
  timer:             "timer",
  reports:           "reports",
  settings:          "settings",
  allDays:           "all-days",
  roadmap:           "roadmap",
  projects:          "projects",
  certifications:    "certifications",
  placement:         "placement",
  syllabusResources: "syllabus-resources",
  resources:         "resources",
  notes:             "notes",
  statistics:        "statistics",
};

// Reverse lookup + legacy aliases so old bookmarks keep working
export const SLUG_TO_VIEW = {
  ...Object.fromEntries(Object.entries(VIEW_SLUGS).map(([id, slug]) => [slug, id])),
  dailyplan:    "today",
  "daily-plan": "today",
  dailymission: "today",
  "daily-mission": "today",
  alldays:      "allDays",
  linkvault:    "resources",
  "link-vault": "resources",
};
