import type { Rule } from "../types.js";
import { SEVERITIES } from "../types.js";
import { rule as hk001 } from "./hooks/PG-HK-001.js";
import { rule as hk002 } from "./hooks/PG-HK-002.js";
import { rule as hk003 } from "./hooks/PG-HK-003.js";
import { rule as hk004 } from "./hooks/PG-HK-004.js";
import { rule as mcp001 } from "./mcp/PG-MCP-001.js";
import { rule as mcp002 } from "./mcp/PG-MCP-002.js";
import { rule as mcp003 } from "./mcp/PG-MCP-003.js";
import { rule as prm001 } from "./permissions/PG-PRM-001.js";
import { rule as prm002 } from "./permissions/PG-PRM-002.js";
import { rule as plg001 } from "./plugin/PG-PLG-001.js";
import { rule as plg002 } from "./plugin/PG-PLG-002.js";
import { rule as sec001 } from "./secrets/PG-SEC-001.js";
import { rule as sec002 } from "./secrets/PG-SEC-002.js";
import { rule as skl001 } from "./skills/PG-SKL-001.js";
import { rule as skl002 } from "./skills/PG-SKL-002.js";
import { rule as skl003 } from "./skills/PG-SKL-003.js";
import { rule as skl004 } from "./skills/PG-SKL-004.js";

function bySeverityThenId(a: Rule, b: Rule): number {
  const bySeverity = SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity);
  return bySeverity !== 0 ? bySeverity : a.id.localeCompare(b.id);
}

/** Every rule, most severe first. */
export const RULES: Rule[] = [
  sec001, sec002,
  hk001, hk002, hk003, hk004,
  skl001, skl002, skl003, skl004,
  prm001, prm002,
  mcp001, mcp002, mcp003,
  plg001, plg002,
].sort(bySeverityThenId);
