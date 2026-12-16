#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const VALID_CHANNELS = new Set(["x", "email", "plg"]);
const URL_REGEX = /https?:\/\/[^\s<>()[\]{}"']+/gi;
const X_URL_LENGTH = 23;
const X_MAX_LENGTH = 280;

const SLOP_RULES = [
  { label: "in today's landscape", regex: /\bin today'?s landscape\b/i },
  { label: "in the current landscape", regex: /\bin the current landscape\b/i },
  { label: "no cenário atual", regex: /\bno cen[aá]rio atual\b/i },
  { label: "unlock", regex: /\bunlock\b/i },
  { label: "desbloqueie", regex: /\bdesbloqueie\b/i },
  { label: "game-changer", regex: /\bgame[- ]changer\b/i },
  { label: "revolutionize / revolucione", regex: /\b(revolutionize|revolucione)\b/i },
  { label: "delve / mergulhe", regex: /\b(delve|mergulhe)\b/i },
  { label: "tapestry", regex: /\btapestry\b/i },
  { label: "seamlessly", regex: /\bseamlessly\b/i },
  { label: "supercharge / potencialize", regex: /\b(supercharge|potencialize)\b/i },
  { label: "unleash", regex: /\bunleash\b/i },
  { label: "cutting-edge", regex: /\bcutting[- ]edge\b/i },
  { label: "next-level", regex: /\bnext[- ]level\b/i },
  { label: "elevate your / eleve seu", regex: /\b(elevate your|eleve seu|eleve sua)\b/i },
  { label: "alavancar", regex: /\balavancar\b/i },
  { label: "sem precedentes", regex: /\bsem precedentes\b/i },
  {
    label: "not about X, it's about Y",
    regex: /\bit'?s not (?:just )?about [^.!?\n]+,\s*it'?s about\b/i,
  },
  {
    label: "não é sobre X, é sobre Y",
    regex: /\bn[aã]o [eé] sobre [^.!?\n]+,\s*[eé] sobre\b/i,
  },
];

const FIRST_LINE_PITCH_RULES = [
  {
    label: "self-intro pitch in first line",
    regex:
      /^(?:hi|hello|hey|ol[aá]|oi|bom dia|boa tarde|boa noite)[,!.\s]+(?:i'?m|i am|we'?re|we are|eu sou|n[oó]s somos|my name|meu nome)\b/i,
  },
  {
    label: "product announcement/pitch in first line",
    regex:
      /\b(we built|we created|i built|i created|introducing|check out our|book a call|schedule a demo|want to buy|lan[cç]amos|criamos uma?|desenvolvemos uma?|conhe[cç]a o|conhe[cç]a a|agendar uma? call)\b/i,
  },
  {
    label: "generic help pitch in first line",
    regex: /\b(i can help you|we help companies|ajudamos empresas a|podemos te ajudar a)\b/i,
  },
];

export function countXChars(text) {
  const normalized = String(text ?? "").replace(/\r\n/g, "\n");
  let count = 0;
  let lastIndex = 0;

  for (const match of normalized.matchAll(URL_REGEX)) {
    const before = normalized.slice(lastIndex, match.index);
    count += [...before].length;
    count += X_URL_LENGTH;
    lastIndex = match.index + match[0].length;
  }

  const tail = normalized.slice(lastIndex);
  count += [...tail].length;
  return count;
}

export function lintCopy(text) {
  const normalized = String(text ?? "").replace(/\r\n/g, "\n");
  const issues = [];

  for (const rule of SLOP_RULES) {
    const match = normalized.match(rule.regex);
    if (match) {
      issues.push({
        rule: "ai-slop",
        detail: `Cliché detected: "${match[0]}" (${rule.label})`,
      });
    }
  }

  const emDashMatches = normalized.match(/—/g) ?? [];
  if (emDashMatches.length > 1) {
    issues.push({
      rule: "em-dash-overuse",
      detail: `Found ${emDashMatches.length} em-dashes (—); max allowed is 1.`,
    });
  }

  const firstLine = normalized
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line.length > 0);

  if (firstLine) {
    for (const rule of FIRST_LINE_PITCH_RULES) {
      if (rule.regex.test(firstLine)) {
        issues.push({
          rule: "pitch-in-first-line",
          detail: `First line opens with a pitch (${rule.label}). Start with concrete friction or observation instead.`,
        });
        break;
      }
    }
  }

  const xLength = countXChars(normalized);
  if (xLength > X_MAX_LENGTH) {
    issues.push({
      rule: "x-length-overflow",
      detail: `X length is ${xLength} chars (max ${X_MAX_LENGTH}, URLs counted as ${X_URL_LENGTH}).`,
    });
  }

  return {
    ok: issues.length === 0,
    xLength,
    maxLength: X_MAX_LENGTH,
    emDashCount: emDashMatches.length,
    issues,
  };
}

export function generatePlaybook({ product, audience, channel }) {
  const cleanProduct = String(product || "").trim();
  const cleanAudience = String(audience || "").trim();
  const cleanChannel = String(channel || "x").trim().toLowerCase();

  if (!cleanProduct) {
    throw new Error("Missing required option: --product");
  }
  if (!cleanAudience) {
    throw new Error("Missing required option: --audience");
  }
  if (!VALID_CHANNELS.has(cleanChannel)) {
    throw new Error(`Invalid --channel "${channel}". Expected one of: x, email, plg.`);
  }

  const channelFocus = {
    x: "X public replies + high-signal DMs (0->500 loop)",
    email: "3-line friction-first cold email + 48h follow-up",
    plg: "Try-yourself zero-signup hook + shareable output artifact",
  }[cleanChannel];

  return `# LAUNCH PLAYBOOK — ${cleanProduct}

- **Product:** ${cleanProduct}
- **Audience:** ${cleanAudience}
- **Primary Channel:** \`${cleanChannel}\` (${channelFocus})

---

## 1. 3-Line Zero-Slop Cold Outreach Templates

Rule: Line 1 = concrete screen/flow friction you observed. Line 2 = mechanism/fix without adjectives. Line 3 = binary, low-friction next step. Never pitch in line 1. Max 1 em-dash.

### Template A — Cold Email (3 lines)
\`\`\`text
Subject: [screen/flow name] on [company]

Saw [specific friction on their flow/onboarding/page] for ${cleanAudience}.
Built ${cleanProduct} to fix that exact step in <5 min without changing your stack.
Worth sending the 2-step teardown or a try-yourself link?
\`\`\`

### Template B — X / LinkedIn DM (3 lines)
\`\`\`text
Your [specific screen/repo/launch] loses ${cleanAudience} at [exact step].
${cleanProduct} removes that bottleneck with [concrete mechanism].
Want the direct link to test it on your own input?
\`\`\`

### Template C — Follow-up (48h later, 2 lines)
\`\`\`text
Ran your [URL/flow] through ${cleanProduct} and saved the output here: [link].
If it misses the mark, tell me what broke.
\`\`\`

---

## 2. X 0->500 Daily Reply Protocol

Goal: earn profile clicks from ${cleanAudience} through concrete utility, never empty praise.

- **Daily quota:** 15–25 replies/day on active threads from ${cleanAudience} and adjacent builders.
- **Hard bans:** no "great post", no "love this", no link-dumping in reply #1, no AI clichés, no slang.
- **Reply formula (2–3 lines max):**
  1. Name the exact UI state, copy line, or bottleneck in their screenshot/post.
  2. Give 1 concrete fix or mechanism they can apply right now.
  3. Stop. Let profile bio + pinned post carry the click to ${cleanProduct}.
- **Conversion check:** track profile visits -> link clicks -> try-yourself starts daily.

---

## 3. PLG Try-Yourself Hook Checklist

- [ ] **Zero-signup first value:** ${cleanAudience} can run ${cleanProduct} on real input in <60 seconds before creating an account.
- [ ] **Concrete input -> concrete output:** prefill 1 realistic example so empty states never block action.
- [ ] **No pitch wall:** output screen shows the result first, upgrade/CTA second.
- [ ] **Single-click shareable artifact:** user can copy markdown/JSON/link to paste into X, Slack, or docs.
- [ ] **Friction telemetry:** log time-to-first-value (TTFV) and drop-off at step 1.

---

## 4. 30-Day Execution Cadence (Primary: \`${cleanChannel}\`)

### Week 1 — Baseline & Hook
- Ship try-yourself entry point for ${cleanProduct} and verify TTFV <60s.
- Build list of 50 target accounts / founders in ${cleanAudience} with 1 observed friction each.
- Run \`launch lint\` on every outreach draft and pinned X post before publishing.

### Week 2 — Daily Distribution Loop
- Execute 20 targeted X replies/day (Section 2) + 10 3-line outreach messages/day (Section 1).
- Document 3 real teardowns/fixes from ${cleanAudience} and publish as raw build logs.

### Week 3 — Double Down on What Converts
- Cut templates with <10% reply rate; rewrite line 1 around the top-converting friction.
- Turn the most requested fix into a standalone mini-tool or preset inside ${cleanProduct}.

### Week 4 — Compound & Systematize
- Review 30-day funnel: impressions -> profile/email opens -> try-yourself runs -> active users.
- Lock winning 3-line copy and reply patterns into the next 30-day sprint.
`;
}

function parseArgs(argv) {
  const args = [];
  const flags = {};

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === "-h" || token === "--help") {
      flags.help = true;
    } else if (token === "-v" || token === "--version") {
      flags.version = true;
    } else if (token === "--json") {
      flags.json = true;
    } else if (token.startsWith("--")) {
      const eqIdx = token.indexOf("=");
      if (eqIdx !== -1) {
        const key = token.slice(2, eqIdx);
        flags[key] = token.slice(eqIdx + 1);
      } else {
        const key = token.slice(2);
        const next = argv[i + 1];
        if (next === undefined || next.startsWith("-")) {
          flags[key] = true;
        } else {
          flags[key] = next;
          i++;
        }
      }
    } else {
      args.push(token);
    }
  }

  return { args, flags };
}

function printHelp() {
  console.log(`@mzphx/launch v0.1.0 — Distribution & launch playbook CLI

Usage:
  launch init --product "<name>" --audience "<target>" --channel "x|email|plg" [--out <file>]
  launch lint <copy.txt> [--json]

Options:
  -h, --help     Show help
  -v, --version  Show version
  --json         Output lint result as JSON`);
}

export function runCli(argv = process.argv.slice(2)) {
  const { args, flags } = parseArgs(argv);

  if (flags.version) {
    console.log("0.1.0");
    return 0;
  }

  if (flags.help || args.length === 0) {
    printHelp();
    return 0;
  }

  const command = args[0];

  if (command === "init") {
    try {
      const content = generatePlaybook({
        product: flags.product,
        audience: flags.audience,
        channel: flags.channel || "x",
      });
      const outPath = path.resolve(process.cwd(), flags.out || "LAUNCH_PLAYBOOK.md");
      fs.writeFileSync(outPath, content, "utf8");
      console.log(`Created ${outPath}`);
      return 0;
    } catch (err) {
      console.error(`Error: ${err.message}`);
      return 1;
    }
  }

  if (command === "lint") {
    const fileArg = args[1];
    if (!fileArg) {
      console.error("Error: Missing file path. Usage: launch lint <copy.txt>");
      return 1;
    }

    const targetPath = path.resolve(process.cwd(), fileArg);
    if (!fs.existsSync(targetPath)) {
      console.error(`Error: File not found: ${targetPath}`);
      return 1;
    }

    const text = fs.readFileSync(targetPath, "utf8");
    const result = lintCopy(text);

    if (flags.json) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      const status = result.ok ? "PASS" : "FAIL";
      console.log(`${status} | X length: ${result.xLength}/${result.maxLength} | Em-dashes: ${result.emDashCount}`);
      for (const issue of result.issues) {
        console.log(`  - [${issue.rule}] ${issue.detail}`);
      }
    }

    return result.ok ? 0 : 1;
  }

  console.error(`Error: Unknown command "${command}". Run "launch --help" for usage.`);
  return 1;
}

const isMain = (() => {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
  }
})();

if (isMain) {
  process.exitCode = runCli();
}
