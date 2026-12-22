import joyboxShot from "../assets/work/joybox.jpg";
import nourShot from "../assets/work/nour.jpg";
import sheikhAnasShot from "../assets/work/sheikh-anas.jpg";

export interface Project {
  name: string;
  description: string;
  tech: string[];
  type: string;
  /** public address and a screenshot of it, when the project has one */
  url?: string;
  image?: string;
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
        "Built and operate FleetOps, a fleet and driver-payroll platform for a Kuwait delivery operator (Laravel 13, React 18) — contracts, daily logs, tiered and zone-based driver pay, client billing, contract profitability, and bank/cash salary disbursement",
        "Guarded its payroll with 330+ automated tests and a golden-master gate that recalculates every payroll sheet against frozen production data before each deploy",
        "Rapidly delivered the 'Riad Alsalheen' TV Channel App from scratch in just one month — live streaming, media playlists, video uploads, and interactive gaming modules",
        "Supervise the Zahi ERP (inventory, invoicing, accounting) — audited 34 reports against the database and fixed sales-return pricing, journal-balance and trial-balance errors",
        "Lead cross-functional development teams through the full SDLC, ensuring on-time delivery of enterprise-grade systems",
        "Act as primary technical architect, translating complex business requirements into actionable sprint milestones and technical specs",
        "Standardized CI/CD workflows and implemented rigorous peer-review processes to maintain high code quality",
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
        "Go developer (Jan — Mar 2026) — engineered a high-concurrency real-time tracking system with Go and WebSocket, using goroutines for low-latency live updates in a microservice that integrates with existing platforms",
        "Laravel developer, Azzain Company, Saudi Arabia (May — Sep 2025) — refactored legacy PHP for a Trips Management Application and ran production deployments over SSH/FTP with 99.9% uptime during critical updates",
        "Ruby on Rails developer (Jun — Nov 2025) — stabilized legacy Rails applications with security patches and database optimization, delivering client features under strict deadlines",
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
        "Architected a Multi-Tenant Task Management System using Laravel and Filament PHP with robust data isolation",
        "Refactored core logic for 'Shefaa' medical reservation platform — optimized consultant-patient workflow and doctor booking engine",
        "Spearheaded the Course Management System — automated certificate issuance, teacher/student scheduling, admin dashboards",
        "Developed high-traffic RESTful APIs for School Management Systems and Doctor Appointment portals",
        "Reduced API response time by 30% by refactoring legacy backend logic and optimizing MySQL queries and indexing",
        "Integrated third-party services and webhooks to automate educational workflows and payment notifications",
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
        "Executed comprehensive test plans, test cases, and regression testing for enterprise web applications",
        "Collaborated with developers to identify, document, and resolve defects",
        "Verified cross-browser compatibility and responsive design for user-facing modules",
      ],
    },
  ] as Job[],

  education: {
    degree: "BSc in Mathematical Statistics",
    institution: "University of Damascus",
    period: "2019 to 2023",
    gpa: "3.5 / 4.0",
  },

  skills: {
    management: [
      "Technical Project Management",
      "Agile / Scrum",
      "ERP Supervision",
      "Team Leadership",
      "SDLC",
    ],
    backend: [
      "PHP / Laravel",
      "Filament PHP",
      "Go (Golang)",
      "Ruby on Rails",
      "RESTful APIs",
      "MySQL",
    ],
    frontend: [
      "Vue.js",
      "JavaScript",
      "Livewire / Alpine.js",
      "HTML5 / CSS3",
      "React (AI-Guided)",
      "Flutter (AI-Guided)",
      "Three.js / WebGL (AI-Guided)",
    ],
    tools: [
      "Git / CI/CD",
      "AWS",
      "SSH / FTP",
      "Postman",
      "n8n Automation",
    ],
    concepts: [
      "Multi-Tenant Architecture",
      "Microservices",
      "Real-Time Data Tracking",
      "Clean Architecture",
      "SOLID Principles",
      "MCP for AI",
    ],
  },

  projects: [
    {
      name: "FleetOps — Fleet & Payroll Platform",
      description:
        "Fleet and driver-payroll platform for a Kuwait delivery operator: contracts, daily logs, tiered and zone-based driver pay, client billing, contract profitability, and bank/cash salary disbursement. Guarded by 330+ automated tests and a golden-master payroll check.",
      tech: ["Laravel 13", "PHP 8.4", "MySQL", "React 18", "PHPUnit"],
      type: "Full Build",
    },
    {
      name: "JoyBox Website — The Box",
      description:
        "Framework-free, scroll-driven 3D company site where the logo is a lit WebGL object that opens as the reader scrolls. GPU fluid simulation, eight live interactive cards, a playable 3D mini-game, Arabic/English, and a no-WebGL fallback.",
      tech: ["TypeScript", "Three.js", "WebGL", "GSAP", "Vite"],
      type: "Frontend (AI-Guided)",
      url: "https://joybox-me.com/en/",
      image: joyboxShot,
    },
    {
      name: "Zahi ERP — Accounting & Distribution",
      description:
        "Accounting-correctness work on a large modular ERP: server-side sales-return pricing, balanced journal entries, trial balance, and opening/closing balances on reports. Audited 34 reports and built a static-analysis tool that runs in CI.",
      tech: ["Laravel 10", "Angular 15", "MySQL", "Node.js"],
      type: "ERP / Accounting",
    },
    {
      name: "Sheikh Anas Al-Dawamneh Platform",
      description:
        "Bilingual Arabic/English academic platform for lectures, sermons, news and events, with in-page live editing, save-and-publish, role-based access, and an image library with cropping. Deployed on a Linux VPS.",
      tech: ["React 18", "Vite", "Express", "SQLite", "Tailwind"],
      type: "Full-Stack (AI-Guided)",
      url: "https://anasdawamna.com/",
      image: sheikhAnasShot,
    },
    {
      name: "Nour Organization Website",
      description:
        "Bilingual RTL/LTR site for a nonprofit: programs, events, blog, gallery and volunteering, with live content editing, JWT roles, a visitor submissions inbox, rate limiting and honeypot protection.",
      tech: ["React 18", "Vite", "Express", "SQLite", "JWT"],
      type: "Full-Stack (AI-Guided)",
      url: "https://nour-org.joybox-me.com/",
      image: nourShot,
    },
    {
      name: "Aalamy School Platform",
      description:
        "One platform that runs several schools, each with its own data and settings: attendance, worksheets and exams, grades and report cards, and messages between school and family. It works on the web and in one mobile app for teachers, parents and students, and keeps working when the connection drops. Covered by 4,500+ automated tests, and now being prepared for launch.",
      tech: ["Laravel 13", "React 19", "Flutter", "Go", "Redis", "MySQL"],
      type: "Web + Mobile (AI-Guided)",
    },
    {
      name: "Riad Alsalheen TV App",
      description:
        "Complete TV channel application delivered from scratch in one month. Features live stream sharing, media playlists, video uploads, and interactive gaming modules.",
      tech: ["Laravel", "PHP", "MySQL", "REST API", "Live Streaming"],
      type: "Project Management",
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
