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
        "Supervise the Zahi ERP: audited 34 reports, fixed the trial balance and sales-return pricing at the root, and added year-end closing with stock count and period lock",
        "Traced 51 invoices posted twice in that ERP to overlapping requests, added a row lock and repaired the live data",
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
      name: "Sheikh Anas Platform",
      description:
        "Lectures, sermons, news and events in Arabic and English, edited right on the page, with roles and an image library.",
      tech: ["React", "Vite", "Express", "SQLite", "Tailwind CSS"],
      type: "Full stack, with AI",
      url: "https://anasdawamna.com/",
    },
    {
      name: "Nour Organization Website",
      description:
        "A nonprofit in Arabic and English: programs, events, blog, gallery and volunteering, edited on the page, with an inbox for what visitors send.",
      tech: ["React", "Vite", "Express", "SQLite", "JWT"],
      type: "Full stack, with AI",
      url: "https://nour-org.joybox-me.com/",
    },
    {
      name: "Riyad Al-Salihin TV App",
      description:
        "Complete TV channel application delivered from scratch in one month. Features live stream sharing, media playlists, video uploads, and interactive gaming modules.",
      tech: ["Laravel", "PHP", "MySQL", "REST API", "Live Streaming"],
      type: "Project Management",
      url: "https://riyadalsalihin.tv/",
    },
    {
      name: "Real-Time Tracking System",
      description:
        "High-concurrency real-time tracking system built with Go and WebSocket. Uses goroutines for minimal-latency live data updates in a microservice architecture.",
      tech: ["Go", "WebSocket", "Microservices", "REST API"],
      type: "Backend (Go)",
    },
    {
      name: "Multi-Tenant Task Manager",
      description:
        "Task management system built with Laravel and Filament PHP featuring robust multi-tenant data isolation and a highly responsive admin interface.",
      tech: ["Laravel", "Filament PHP", "Multi-Tenancy", "MySQL"],
      type: "Backend",
    },
    {
      name: "Shefaa Medical Platform",
      description:
        "Comprehensive medical reservation system with optimized consultant-patient workflows, doctor booking engine, and multi-role access control.",
      tech: ["Laravel", "PHP", "MySQL", "REST API"],
      type: "Backend",
    },
    {
      name: "Course Management System",
      description:
        "Full-featured LMS with automated certificate issuance, teacher/student scheduling, admin dashboards, and third-party webhook integrations.",
      tech: ["Laravel", "PHP", "MySQL", "REST API", "Filament"],
      type: "Backend",
    },
    {
      name: "Trips Management App",
      description:
        "Refactored legacy PHP codebase for trips & booking platform. Designed new APIs and managed FTP deployments with 99.9% uptime.",
      tech: ["Laravel", "PHP", "MySQL", "FTP/SSH"],
      type: "Backend (Contract)",
    },
    {
      name: "AI Code Review Pipeline",
      description:
        "n8n automation workflow that captures Git pushes, sends committed code to AI for full logic and quality review, maintains commit history, and delivers detailed email reports per repository. Includes SRS documentation for project context awareness.",
      tech: ["n8n", "Git Webhooks", "AI APIs", "Email API", "Automation"],
      type: "Automation + AI",
    },
    {
      name: "School Management System",
      description:
        "Complete school administration platform with grade tracking, attendance systems, and multi-role admin dashboards.",
      tech: ["Laravel", "PHP", "MySQL", "Filament"],
      type: "Backend",
    },
    {
      name: "CRM & Accounting System",
      description:
        "Customer relationship management platform with financial reporting tools, data validation pipelines, and granular role-based access control.",
      tech: ["Laravel", "PHP", "MySQL", "REST API"],
      type: "Backend",
    },
    {
      name: "Doctor Appointment System",
      description:
        "Healthcare scheduling platform with clinic management tools, patient records, and multi-role support for doctors, nurses, and administrators.",
      tech: ["Laravel", "PHP", "MySQL"],
      type: "Backend",
    },
    {
      name: "AI Medicine Reader",
      description:
        "Innovative AI-powered accessibility tool that identifies medicine names to assist visually impaired users. Combines backend engineering with AI integration.",
      tech: ["Laravel", "AI/ML APIs", "PHP", "REST API"],
      type: "Backend + AI",
    },
    {
      name: "Legacy Rails Maintenance",
      description:
        "Maintained and optimized legacy Ruby on Rails applications for freelance clients. Refactored codebases for performance, security, and extended lifecycle.",
      tech: ["Ruby on Rails", "Ruby", "PostgreSQL"],
      type: "Freelance",
    },
  ] as Project[],

  languages: [
    { name: "Arabic", level: "Native" },
    { name: "English", level: "Advanced" },
  ],
};
