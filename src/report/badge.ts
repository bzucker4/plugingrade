import type { Grade, ScanResult } from "../types.js";

const COLORS: Record<Grade, string> = {
  A: "brightgreen",
  B: "green",
  C: "yellow",
  D: "orange",
  F: "red",
};

const INDENT = 2;

/** A shields.io endpoint badge: https://shields.io/badges/endpoint-badge */
export function renderBadge(result: ScanResult): string {
  const { grade } = result.score;
  return JSON.stringify({ schemaVersion: 1, label: "PluginGrade", message: grade, color: COLORS[grade] }, null, INDENT) + "\n";
}
