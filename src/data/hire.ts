/** One question in the "What do you need?" section. */
export interface Question {
  ask: string;
  /** how the answer is introduced in the message */
  say: string;
  /** no options means the visitor types the answer */
  options?: string[];
  /** more than one option can be picked */
  many?: boolean;
  /** drawn as columns that grow from the first option on; the last one means "I don't know" */
  columns?: boolean;
}

export const HIRE = {
  project: {
    pick: "I have a project",
    opening: "I have a project for you.",
    questions: [
      {
        ask: "What should I build?",
        say: "I need",
        many: true,
        options: ["Website", "Mobile app", "Web system or ERP", "Payroll or accounting", "Backend or API", "Live tracking", "AI automation", "Something else"],
      },
      {
        ask: "What is your budget?",
        say: "Budget",
        columns: true,
        options: ["Under $1k", "$1k to $3k", "$3k to $10k", "Over $10k", "Not sure yet"],
      },
      { ask: "When do you need it?", say: "When", options: ["As soon as possible", "In 1 to 3 months", "No rush"] },
    ],
  },
  job: {
    pick: "I have a job offer",
    opening: "I have a job offer for you.",
    questions: [
      { ask: "What is the role?", say: "Role", many: true, options: ["Project manager", "Backend engineer", "Team lead", "Something else"] },
      { ask: "What kind of job?", say: "Type", options: ["Full-time", "Part-time", "Contract"] },
      { ask: "Where?", say: "Where", options: ["Remote", "Hybrid", "On site"] },
      { ask: "What does it pay per month?", say: "Monthly pay" },
    ],
  },
} satisfies Record<string, { pick: string; opening: string; questions: Question[] }>;

export type Kind = keyof typeof HIRE;
