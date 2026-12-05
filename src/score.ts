import type { Finding, Grade, Score, Severity } from "./types.js";

const CRITICAL_COST = 40;
const HIGH_COST = 15;
const MEDIUM_COST = 5;
const LOW_COST = 1;
export const POINTS_LOST: Record<Severity, number> = {
  critical: CRITICAL_COST,
  high: HIGH_COST,
  medium: MEDIUM_COST,
  low: LOW_COST,
};

const MAX_POINTS = 100;
/** One repeated problem, such as the same gap in 30 plugins of a marketplace, costs at most this many findings' worth. */
export const MAX_CHARGED_PER_RULE = 3;
const A_FLOOR = 90;
const B_FLOOR = 75;
const C_FLOOR = 60;
const D_FLOOR = 40;
const GRADE_FLOORS: { grade: Grade; min: number }[] = [
  { grade: "A", min: A_FLOOR },
  { grade: "B", min: B_FLOOR },
  { grade: "C", min: C_FLOOR },
  { grade: "D", min: D_FLOOR },
];

function gradeFor(points: number, counts: Record<Severity, number>): Grade {
  if (counts.critical > 0) return "F";
  const floor = GRADE_FLOORS.find((g) => points >= g.min && !(g.grade === "A" && counts.high > 0));
  return floor?.grade ?? "F";
}

function pointsLost(active: Finding[]): number {
  const perRule = active.reduce<Map<string, { severity: Severity; n: number }>>((acc, f) => {
    const prev = acc.get(f.ruleId);
    return acc.set(f.ruleId, { severity: f.severity, n: (prev?.n ?? 0) + 1 });
  }, new Map());
  return [...perRule.values()].reduce(
    (sum, r) => sum + POINTS_LOST[r.severity] * Math.min(r.n, MAX_CHARGED_PER_RULE),
    0,
  );
}

/**
 * 100 points minus a fixed cost per active finding, with each rule charged for at most
 * MAX_CHARGED_PER_RULE findings. Any Critical finding is an F.
 */
export function score(findings: Finding[]): Score {
  const active = findings.filter((f) => !f.suppressed);
  const counts: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0 };
  active.forEach((f) => {
    counts[f.severity] += 1;
  });
  const lost = pointsLost(active);
  const points = Math.max(0, MAX_POINTS - lost);
  return { points, grade: gradeFor(points, counts), counts, suppressed: findings.length - active.length };
}
