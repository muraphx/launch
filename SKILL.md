---
name: launch
description: Use when generating a launch distribution playbook or linting X/cold-outreach copy for AI slop and 280-char limits.
---

# `@mzphx/launch`

Zero-dependency distribution playbook generator and anti-slop copy linter (`Cru de Trincheira` voice).

## Commands

### 1. Generate `LAUNCH_PLAYBOOK.md`
```bash
npx @mzphx/launch init --product "<name>" --audience "<target>" --channel "x|email|plg"
```
Optional: `--out <path>` (defaults to `./LAUNCH_PLAYBOOK.md`).

Generates:
- 3-line zero-slop cold outreach templates (email, DM, follow-up)
- X `0->500` daily reply protocol (concrete friction/mechanism, zero empty praise)
- PLG try-yourself hook checklist (<60s TTFV, zero signup wall)
- 30-day execution cadence tailored to `x`, `email`, or `plg`

### 2. Lint outbound / X copy
```bash
npx @mzphx/launch lint <copy.txt> [--json]
```
Checks:
- **AI slop clichés** (EN + PT-BR, e.g. *"in today's landscape"*, *"no cenário atual"*, *"unlock"*, *"desbloqueie"*, *"not about X, it's about Y"*)
- **Em-dash overuse** (`> 1` em-dash `—`)
- **Pitch in first line** (self-intro or product announcement instead of concrete friction)
- **X 280-char limit** (every `http(s)://...` URL counts as exactly 23 chars)

Exit codes: `0` on pass, `1` on lint failure or invalid arguments.
