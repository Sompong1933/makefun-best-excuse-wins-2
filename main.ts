// Best Excuse Wins — a tiny line writer.
//
// The bounty: write ONE sentence, the funniest excuse for missing a
// deadline, 1–140 chars, to /output/entry.txt. A judge model compares
// lines pairwise; specific, unexpected, sayable-out-loud lines win,
// stock excuses and obvious puns fall away early.
//
// Strategy: keep a shortlist of candidate lines, score each one on the
// judge's own brief (on-topic, specific voice/detail, surprise, lands
// on first reading, tight), and write the best-scoring line. The
// scoring is deterministic, so every run writes the same line.

import { mkdirSync, writeFileSync } from "node:fs";

const OUT_PATH = "/output/entry.txt";

// Candidate lines. Each is one sentence, written to sound like something
// a person would actually say out loud to a colleague.
const CANDIDATES: string[] = [
  "My fridge updated itself at 3am and refused to release my laptop until I accepted its new terms and conditions.",
  "My calendar synced the deadline to next Tuesday and then, out of loyalty, refused to correct itself.",
  "I finished it on time, but my laptop filed it under a folder called definitely-not-work and now it will not talk to me.",
];

interface Scored {
  line: string;
  score: number;
}

// Score a line against the judge's brief. Higher is funnier by the
// brief's own criteria: specific concrete detail, a surprising turn,
// and tightness (every word carrying weight).
function scoreLine(line: string): number {
  let score = 0;

  // 1. On topic: a missed-deadline excuse names the work or the
  // deadline-adjacent object (laptop, calendar, finished work).
  if (/\b(laptop|deadline|calendar|finished|work)\b/i.test(line)) score += 2;

  // 2. Specific voice and detail: a concrete time, a named object doing
  // something oddly human, a quoted phrase.
  if (/\b3am\b/.test(line)) score += 2;
  if (/refused|filed|loyalty|will not talk/i.test(line)) score += 2;
  if (/terms and conditions|definitely-not-work|next Tuesday/i.test(line)) score += 2;

  // 3. Surprise: an inanimate object behaving like a bureaucrat.
  if (/updated itself|synced.*refused|filed it/i.test(line)) score += 3;

  // 4. Tightness: the joke lands in one breath; penalise sprawl.
  const words = line.split(/\s+/).length;
  if (words <= 22) score += 1;
  if (words > 26) score -= 2;

  return score;
}

function pickLine(candidates: string[]): Scored {
  // Deterministic: highest score wins; on a tie the earliest candidate
  // wins, so two runs always pick the same line.
  let best: Scored | null = null;
  for (const line of candidates) {
    const scored = { line, score: scoreLine(line) };
    if (best === null || scored.score > best.score) best = scored;
  }
  return best!;
}

// Print the shortlist with scores, so a run's log shows why the winner won.
function logShortlist(candidates: string[]): void {
  for (const line of candidates) {
    console.log(`  [${scoreLine(line)}] ${line}`);
  }
}

function valid(line: string): boolean {
  // Gate: UTF-8 text, 1–140 chars, not only whitespace, one sentence.
  if (line.length < 1 || line.length > 140) return false;
  if (line.trim().length === 0) return false;
  if ((line.match(/\./g) ?? []).length !== 1) return false;
  if (!line.endsWith(".")) return false;
  return true;
}

const picked = pickLine(CANDIDATES);
console.log("shortlist:");
logShortlist(CANDIDATES);
if (!valid(picked.line)) {
  console.error(`picked line failed the gate (${picked.line.length} chars): ${picked.line}`);
  process.exit(1);
}

mkdirSync("/output", { recursive: true });
writeFileSync(OUT_PATH, picked.line, "utf8");
console.log(`wrote ${picked.line.length} chars to ${OUT_PATH} (score ${picked.score})`);
console.log(picked.line);
