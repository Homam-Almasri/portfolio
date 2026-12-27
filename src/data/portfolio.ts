export interface Project {
  name: string;
  description: string;
  tech: string[];
  type: string;
  url?: string;
}

export interface Job {
  title: string;
  company: string;
  period: string;
  /** first and last month, as [year, month]; no end means the job is current */
  start: [number, number];
  end?: [number, number];
  type: string;
  location: string;
  highlights: string[];
}

export const CV_URL = `${import.meta.env.BASE_URL}Homam-Almasri-CV.pdf`;

export const portfolio = {
  personal: {
    name: "Homam Almasri",
    title: "Technical Project Manager & Backend Engineer",
    email: "Homamalmasri5@gmail.com",
    phone: "+963 982 246 606",
    phone2: "+963 962 734 664",
    /** where the "What do you need?" section sends its message */
    whatsapp: "+963 982 246 606",
    location: "Damascus, Syria",
    socials: {
      github: "https://github.com/Homam-Almasri",
      linkedin: "https://linkedin.com/in/homam-almasri",
    },
  },

  experience: [
    {
      title: "Technical Project Manager",
      company: "JoyBox Company",
      period: "Sep 2025 to Present",
      start: [2025, 9],
      type: "Full-Time",
      location: "Damascus, Syria",
      highlights: [
        "Lead the team through the whole cycle: scope, architecture, sprint plans, code review, release and support",
        "Built and operate FleetOps, a payroll and operations platform for a delivery fleet in Kuwait (Laravel 13, React 19, MySQL)",
        "Guard its payroll with 530+ automated tests and a gate that recalculates frozen production months before each release. An independent recalculation of one month matched on all 1,974 checks",
        "Supervise the Zahi ERP with a team: we audited 34 reports, fixed the trial balance and sales-return pricing, and added year-end closing",
        "With the same team, traced 51 invoices posted twice to overlapping requests, added a row lock and repaired the live data",
        "Delivered a TV channel app from zero in one month, then its bilingual website with live streams",
        "Took over a live school system with no version control on its server, stabilized it, then led its rebuild from zero as Aalamy",
        "Set up Odoo 20 on Docker and PostgreSQL with a client pipeline for JoyBox, an official Odoo partner",
        "Standardized CI/CD and peer review, and automated a first review of every Git push with n8n and AI",
      ],
    },
    {
      title: "Freelance & Contract Work",
      company: "Self-Employed",
      period: "May 2025 to Mar 2026",
      start: [2025, 5],
      end: [2026, 3],
      type: "Freelance / Contract",
      location: "Remote",
      highlights: [
        "Go developer, Jan to Mar 2026: wrote a real-time tracking microservice with WebSocket and goroutines, built for many live connections at low latency",
        "Ruby on Rails developer, Jun to Nov 2025: stabilized legacy Rails applications with security patches and database tuning, and shipped client features on tight deadlines",
        "Laravel developer at Azzain Company, Saudi Arabia, May to Sep 2025: refactored a legacy PHP trips management application and ran its production deployments with 99.9% uptime",
      ],
    },
    {
      title: "Back-End Laravel Developer",
      company: "JoyBox Company",
      period: "Apr 2023 to Aug 2025",
      start: [2023, 4],
      end: [2025, 8],
      type: "Full-Time",
      location: "Damascus, Syria",
      highlights: [
        "Built a multi-tenant task management system on Filament with strict data isolation between companies",
        "Reworked the core of Shefaa, a medical platform: the consultation workflow and the booking engine",
        "Built a course management system with automatic certificates, scheduling and admin dashboards",
        "Wrote REST APIs for school and clinic portals and cut response time by 30% through query tuning and MySQL indexing",
        "Connected payment and education services through third-party APIs and webhooks",
      ],
    },
    {
      title: "Software Tester & Laravel Developer",
      company: "JoyBox Company",
      period: "Jan 2023 to Apr 2023",
      start: [2023, 1],
      end: [2023, 4],
      type: "Full-Time",
      location: "Damascus, Syria",
      highlights: [
        "Wrote and ran test plans, regression tests, and cross-browser and responsive checks for company web applications",
      ],
    },
  ] as Job[],

  education: {
    degree: "BSc in Mathematical Statistics",
    institution: "University of Damascus",
    period: "2019 to 2023",
    gpa: "3.5 / 4.0",
  },

  skills: [
    ["Backend", "PHP, Laravel 10 to 13, Filament, REST APIs, Sanctum, queues, Go, WebSocket, Node.js, Ruby on Rails"],
    ["Data", "MySQL, PostgreSQL, SQLite, Redis, multi-tenant design, query tuning, data migrations"],
    ["Web and mobile", "React, TypeScript, Vite, Tailwind CSS, Flutter, Three.js, WebGL, GSAP, Livewire, Alpine.js, Vue.js, Angular"],
    ["Testing", "PHPUnit, Pest, Vitest, Playwright, PHPStan, golden-master and end-to-end tests"],
    ["Infrastructure", "Linux VPS, Apache, Docker, Git, CI/CD, GitHub Actions, systemd, AWS, SSH, Postman"],
    ["AI", "Claude Code (sub-agents, skills, MCP connectors), prompt engineering, n8n, Gemini, AI code review"],
    ["Management", "Agile, Scrum, scope and acceptance criteria, team leadership, code review, ERP and Odoo projects"],
  ] as [string, string][],

  /** what does not have a scene of its own on the page */
  projects: [
    {
      name: "Payroll Gate",
      description:
        "The release check of a payroll as public code: it recalculates a frozen month and refuses the release when a single figure moves. Invented data.",
      tech: ["PHP", "PHPUnit", "PHPStan", "GitHub Actions"],
      type: "Open code",
      url: "https://github.com/Homam-Almasri/payroll-gate",
    },
    {
      name: "Zahi Static Checks",
      description:
        "Finds permission, endpoint and type errors across a Laravel and Angular codebase before they merge. A baseline makes CI fail only on new ones.",
      tech: ["Node.js", "Laravel", "Angular"],
      type: "Tooling",
    },
    {
      name: "Motion films",
      description: "3D launch films and long video guides, made with AI and rendered from scripts.",
      tech: ["Blender", "Python", "Playwright", "ffmpeg"],
      type: "3D and AI",
    },
    {
      name: "Real-Time Tracking System",
      description:
        "High-concurrency real-time tracking system built with Go and WebSocket. Uses goroutines for minimal-latency live data updates in a microservice architecture.",
      tech: ["Go", "WebSocket", "Microservices", "REST API"],
      type: "Backend (Go)",
    },
    {
      name: "AI Code Review Pipeline",
      description:
        "n8n automation workflow that captures Git pushes, sends committed code to AI for full logic and quality review, maintains commit history, and delivers detailed email reports per repository. Includes SRS documentation for project context awareness.",
      tech: ["n8n", "Git Webhooks", "AI APIs", "Email API", "Automation"],
      type: "Automation + AI",
    },
    {
      name: "Riyad Al-Salihin TV App",
      description:
        "Complete TV channel application delivered from scratch in one month. Features live stream sharing, media playlists, video uploads, and interactive gaming modules.",
      tech: ["Laravel", "PHP", "MySQL", "REST API", "Live Streaming"],
      type: "Project Management",
      url: "https://riyadalsalihin.tv/",
    },
  ] as Project[],

  languages: [
    { name: "Arabic", level: "Native" },
    { name: "English", level: "Advanced" },
  ],
};
