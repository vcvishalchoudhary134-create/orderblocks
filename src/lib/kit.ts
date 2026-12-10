// The kit's pages, opened inside the frame through the URL hash. Its overview pages live on Home and its
// everyday pages on Journal; the rest are split between Tools (risk) and Guides (growth and downloads).
export type Sections = [string, [string, string][]][];
export const RISK: Sections = [
  ["", [["calc", "Risk Calculator"], ["risk", "Risk & Discipline"], ["mistakes", "Mistake Tracker"], ["capital", "Capital Tracker"]]],
];
export const GROWTH: Sections = [
  ["Growth", [["weekly", "Weekly Review"], ["planner", "2027 Goal Planner"], ["playbook", "Playbook"], ["learning", "Learning Log"], ["setup", "Setup"]]],
];
