# PluginGrade rules

Generated from the rule definitions in `src/rules/`. Run `npm run docs` after changing a rule.

| ID | Severity | Rule |
| --- | --- | --- |
| [PG-HK-001](PG-HK-001.md) | Critical | Hook downloads and runs remote code |
| [PG-SEC-001](PG-SEC-001.md) | Critical | Committed secret |
| [PG-HK-002](PG-HK-002.md) | High | Network code on every tool call or prompt |
| [PG-HK-003](PG-HK-003.md) | High | Hook writes outside the project |
| [PG-MCP-001](PG-MCP-001.md) | High | Unpinned MCP server package |
| [PG-MCP-002](PG-MCP-002.md) | High | Remote MCP server over plain HTTP |
| [PG-PRM-001](PG-PRM-001.md) | High | Unrestricted shell or bypassed permissions |
| [PG-SKL-001](PG-SKL-001.md) | High | Hidden content in instruction files |
| [PG-SKL-002](PG-SKL-002.md) | High | Instruction override or concealment |
| [PG-HK-004](PG-HK-004.md) | Medium | Hook script outside the plugin folder |
| [PG-MCP-003](PG-MCP-003.md) | Medium | Secret typed into MCP config |
| [PG-PRM-002](PG-PRM-002.md) | Medium | Open web access plus broad file reads |
| [PG-SEC-002](PG-SEC-002.md) | Medium | Env file can be committed |
| [PG-SKL-003](PG-SKL-003.md) | Medium | Skill script fetches or decodes code to run |
| [PG-SKL-004](PG-SKL-004.md) | Medium | Web-facing subagent with every tool |
| [PG-PLG-001](PG-PLG-001.md) | Low | Missing plugin metadata or security policy |
| [PG-PLG-002](PG-PLG-002.md) | Low | Marketplace source not pinned |
