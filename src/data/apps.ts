import coachWhole from "../assets/apps/coach-whole.webp";
import coach from "../assets/apps/coach.webp";
import press from "../assets/apps/press.webp";
import schoolWhole from "../assets/apps/school-whole.webp";
import school from "../assets/apps/school.webp";
import tasks from "../assets/apps/tasks.webp";
import tree from "../assets/apps/tree.webp";
import type { Light } from "../lib/lights";

export interface App {
  key: "school" | "tasks" | "coach";
  /** the name, one word on each side of the phone */
  words: [string, string];
  /** the second word is Arabic */
  rtl?: boolean;
  light: Light;
  say: string;
  facts: string;
  tech: string[];
  /** shown where the 3D scene cannot run */
  still: string;
}

export const APPS: App[] = [
  {
    key: "school",
    words: ["Aalamy", "عالمي"],
    rtl: true,
    light: "emerald",
    say: "One platform for whole schools. Teachers, parents and students share one app, and it keeps working without a connection.",
    facts: "Ten weeks of work, 4,500+ automated tests. Not launched yet.",
    tech: ["Laravel 13", "React 19", "Flutter", "Go", "Redis", "MySQL"],
    still: schoolWhole,
  },
  {
    key: "tasks",
    words: ["Task", "Platform"],
    light: "coral",
    say: "Say a task out loud and it is written down for you. The team sees who is doing what, right now.",
    facts: "550+ API tests. On real phones, not in the stores yet.",
    tech: ["Laravel 13", "React 19", "TypeScript", "Tailwind CSS", "Flutter"],
    still: tasks,
  },
  {
    key: "coach",
    words: ["Coaching", "App"],
    light: "copper",
    say: "50 exercises in motion, with the working muscles lit. Programs, meals and a store for coaches and the people they train.",
    facts: "On real phones, not in the stores yet.",
    tech: ["Laravel 13", "Flutter", "Blender", "Python"],
    still: coachWhole,
  },
];

/** What the scene draws: a screen for each phone, and what comes out of it. */
export const APP_FILES: Record<string, string> = { school, tasks, coach, tree, press };
