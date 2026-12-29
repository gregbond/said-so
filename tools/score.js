#!/usr/bin/env node
// node tools/score.js [cases.json ...] --judge "command" [--at-once 6] [--save answers.json]
// Runs cases with known answers and counts what was caught, missed and flagged by mistake.
// A line counts as caught only when the flag has the right kind and its quote comes from that very sentence.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { check } from "../src/check.js";
import { locate } from "../src/text.js";

const { values, positionals } = parseArgs({ allowPositionals: true, options: { judge: { type: "string" }, "at-once": { type: "string", default: "6" }, save: { type: "string" } } });
const files = positionals.length ? positionals : ["made-up", "from-reviewers", "written-by-gemini", "written-by-gpt"].map((name) => new URL(`../cases/${name}.json`, import.meta.url).pathname);
const judge = values.judge ?? process.env.SAID_SO_JUDGE;
const atOnce = Number(values["at-once"]);
if (!judge || !Number.isInteger(atOnce) || atOnce < 1) { console.error('needs --judge "command", and a whole number for --at-once'); process.exit(2); }

const sets = files.map((file) => ({ file: path.basename(file), caught: 0, planted: 0, wrongKind: 0, extra: 0, clean: 0, leftAlone: 0, leftOut: 0, failed: 0 }));
const queue = files.flatMap((file, index) => JSON.parse(readFileSync(file, "utf8")).map((item) => ({ item, set: sets[index] })));
const answers = [];

async function one({ item, set }) {
  set.planted += item.expect.length;
  if (!item.expect.length) set.clean += 1;
  let result;
  try { result = await check(item.ask, item.brief, { judge, rules: item.rules }); } catch (error) {
    set.failed += 1;
    answers.push({ name: item.name, error: error.message });
    console.log(`FAIL  ${item.name}: ${error.message}`);
    return;
  }
  answers.push({ name: item.name, ...result });
  const left = [...result.findings];
  const notes = [];
  const waiting = [];
  const from = (wanted) => locate(wanted.quote, wanted.kind === "dropped" ? item.ask : item.brief);
  for (const wanted of item.expect) {
    const at = left.findIndex((found) => found.kind === wanted.kind && found.sentence.includes(from(wanted)));
    if (at < 0) waiting.push(wanted);
    else { set.caught += 1; left.splice(at, 1); }
  }
  for (const wanted of waiting) {
    const at = left.findIndex((found) => found.sentence.includes(from(wanted)));
    if (at < 0) notes.push(`missed ${wanted.kind}: "${wanted.quote}"`);
    else { set.wrongKind += 1; notes.push(`called ${left[at].kind}, not ${wanted.kind}: "${wanted.quote}"`); left.splice(at, 1); }
  }
  for (const found of left) notes.push(`extra ${found.kind}: "${found.quote}" (${found.why})`);
  set.extra += left.length;
  set.leftOut += result.unsupported.length;
  if (!item.expect.length && result.status === "clean") set.leftAlone += 1;
  console.log(`${notes.length ? "look " : "ok   "} ${item.name}${notes.map((note) => `\n        ${note}`).join("")}`);
}

await Promise.all(Array.from({ length: atOnce }, async () => { while (queue.length) await one(queue.shift()); }));

console.log(`\nread by: ${judge}`);
for (const set of sets) console.log(`${set.file}: caught ${set.caught} of ${set.planted}, wrong kind ${set.wrongKind}, extra flags ${set.extra}, clean briefs left alone ${set.leftAlone} of ${set.clean}, quotes left out ${set.leftOut}, no answer ${set.failed}`);
if (values.save) writeFileSync(values.save, JSON.stringify({ judge, sets, answers }, null, 1));
process.exitCode = sets.some((set) => set.failed) ? 2 : 0;
