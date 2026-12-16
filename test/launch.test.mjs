import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { countXChars, generatePlaybook, lintCopy } from "../bin/launch.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BIN_PATH = path.resolve(__dirname, "../bin/launch.mjs");

test("countXChars counts URLs as exactly 23 chars", () => {
  const longUrl = "https://example.com/very/long/path/with/many/segments?utm_source=test&ref=launch";
  const textWithLongUrl = `Check this flow ${longUrl}`;
  // "Check this flow " (16) + 23 = 39
  assert.equal(countXChars(textWithLongUrl), 39);

  const shortUrl = "https://a.co";
  const textWithShortUrl = `Link: ${shortUrl}`;
  // "Link: " (6) + 23 = 29
  assert.equal(countXChars(textWithShortUrl), 29);
});

test("lintCopy passes clean observation-first copy with long URL under 280 X chars", () => {
  const longUrl = "https://mzphx.io/tools/caliper/teardown/very-long-slug-that-exceeds-sixty-characters";
  const prefix = "a".repeat(250);
  // 250 + 1 space + 23 (URL) = 274 <= 280, even though raw string length is > 330
  const copy = `${prefix} ${longUrl}`;
  const result = lintCopy(copy);
  assert.equal(result.ok, true);
  assert.equal(result.xLength, 274);
  assert.equal(result.issues.length, 0);
});

test("lintCopy fails X 280-char overflow when short URL expands to 23 chars", () => {
  const shortUrl = "https://a.b"; // 11 chars raw, 23 chars on X
  const prefix = "x".repeat(258); // 258 + 1 + 23 = 282 > 280 (raw = 270)
  const copy = `${prefix} ${shortUrl}`;
  const result = lintCopy(copy);
  assert.equal(result.ok, false);
  assert.equal(result.xLength, 282);
  assert.ok(result.issues.some((i) => i.rule === "x-length-overflow"));
});

test("lintCopy detects EN and PT-BR AI slop clichés", () => {
  const enResult = lintCopy("In today's landscape, it's not about speed, it's about clarity.");
  assert.equal(enResult.ok, false);
  assert.ok(enResult.issues.some((i) => i.rule === "ai-slop"));

  const ptResult = lintCopy("No cenário atual, desbloqueie seu crescimento agora.");
  assert.equal(ptResult.ok, false);
  assert.ok(ptResult.issues.some((i) => i.rule === "ai-slop"));
});

test("lintCopy detects em-dash overuse (> 1)", () => {
  const single = lintCopy("Checkout drops at step 2 — mobile keyboard hides CTA.");
  assert.equal(single.ok, true);

  const overuse = lintCopy("Step 1 — broken — and step 2 — slow.");
  assert.equal(overuse.ok, false);
  assert.ok(overuse.issues.some((i) => i.rule === "em-dash-overuse"));
});

test("lintCopy detects pitch in first line", () => {
  const pitch = lintCopy("Hi, I'm Murilo and we built a new analytics tool.\nHere is the link.");
  assert.equal(pitch.ok, false);
  assert.ok(pitch.issues.some((i) => i.rule === "pitch-in-first-line"));

  const ptPitch = lintCopy("Criamos uma plataforma para founders.\nVeja como funciona.");
  assert.equal(ptPitch.ok, false);
  assert.ok(ptPitch.issues.some((i) => i.rule === "pitch-in-first-line"));
});

test("generatePlaybook renders all required sections and validates channel", () => {
  const md = generatePlaybook({
    product: "Caliper",
    audience: "Micro-SaaS founders",
    channel: "plg",
  });

  assert.match(md, /Caliper/);
  assert.match(md, /Micro-SaaS founders/);
  assert.match(md, /3-Line Zero-Slop Cold Outreach Templates/);
  assert.match(md, /X 0->500 Daily Reply Protocol/);
  assert.match(md, /PLG Try-Yourself Hook Checklist/);
  assert.match(md, /30-Day Execution Cadence/);

  assert.throws(
    () => generatePlaybook({ product: "X", audience: "Y", channel: "tiktok" }),
    /Invalid --channel/
  );
});

test("CLI init and lint end-to-end", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "mzphx-launch-test-"));

  try {
    const initRes = spawnSync(
      process.execPath,
      [BIN_PATH, "init", "--product", "Caliper", "--audience", "SaaS founders", "--channel", "x"],
      { cwd: tmpDir, encoding: "utf8" }
    );
    assert.equal(initRes.status, 0, initRes.stderr);
    const playbookPath = path.join(tmpDir, "LAUNCH_PLAYBOOK.md");
    assert.equal(fs.existsSync(playbookPath), true);

    const goodFile = path.join(tmpDir, "good.txt");
    fs.writeFileSync(
      goodFile,
      "Checkout button is below the fold on 375px viewports.\nMove it sticky above the keyboard.\nhttps://mzphx.io",
      "utf8"
    );
    const lintGood = spawnSync(process.execPath, [BIN_PATH, "lint", "good.txt", "--json"], {
      cwd: tmpDir,
      encoding: "utf8",
    });
    assert.equal(lintGood.status, 0);
    const parsedGood = JSON.parse(lintGood.stdout);
    assert.equal(parsedGood.ok, true);

    const badFile = path.join(tmpDir, "bad.txt");
    fs.writeFileSync(
      badFile,
      "Hi, I'm Alex and we built a game-changer — unlock growth — today.",
      "utf8"
    );
    const lintBad = spawnSync(process.execPath, [BIN_PATH, "lint", "bad.txt", "--json"], {
      cwd: tmpDir,
      encoding: "utf8",
    });
    assert.equal(lintBad.status, 1);
    const parsedBad = JSON.parse(lintBad.stdout);
    assert.equal(parsedBad.ok, false);
    assert.ok(parsedBad.issues.length >= 3);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
