#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { check } from "../src/check.js";
import { report } from "../src/report.js";

const HELP = `said-so <ask> <brief> [more briefs] --judge <command>

Compares what you asked with the brief an agent wrote next. Flags limits you didn't
set, limits of yours that got lost, and approvals your words don't show. Every brief
is compared with your own words, never with the brief before it.

  <ask>              a text file with what you said, or - to read it from a pipe
  <brief>            a text file with the brief, or several to follow a chain
  --judge <command>  the model that reads them: any command that takes a prompt from
                     a pipe and prints an answer. Or set SAID_SO_JUDGE. For example:
                       claude -p --tools "" --safe-mode
                       codex exec --sandbox read-only --skip-git-repo-check --ephemeral -
  --rules <file>     standing rules you wrote yourself, so a brief that repeats one
                     isn't flagged. Repeatable
  --json             print one JSON object per brief
  --help             show this

It only reports. A flag never changes the exit code: 0 means it ran, 2 means it couldn't.`;

function stop(message) {
  console.error(`said-so: ${message}`);
  process.exit(2);
}

let args;
try {
  args = parseArgs({
    allowPositionals: true,
    options: { rules: { type: "string", multiple: true, default: [] }, judge: { type: "string" }, json: { type: "boolean" }, help: { type: "boolean", short: "h" } },
  });
} catch (error) {
  stop(error.message);
}
const { values, positionals } = args;
if (values.help) { console.log(HELP); process.exit(0); }
if (positionals.length < 2) stop("needs your words and at least one brief. Try --help");
if (positionals.filter((name) => name === "-").length > 1) stop("only one text can come from a pipe");
const judge = values.judge ?? process.env.SAID_SO_JUDGE;
if (!judge) stop("needs --judge, a command for the model that reads the texts. Try --help for examples");

const read = (name) => {
  try { return readFileSync(name === "-" ? 0 : name, "utf8"); } catch (error) { return stop(`can't read ${name}: ${error.code ?? error.message}`); }
};
const [ask, ...briefs] = positionals.map(read);
const rules = values.rules.map(read).join("\n\n");

const results = await Promise.all(
  briefs.map(async (brief, index) => {
    const name = positionals[index + 1];
    try { return { name, ...(await check(ask, brief, { judge, rules })) }; } catch (error) { return { name, status: "failed", error: error.message }; }
  }),
);
for (const result of results) {
  if (values.json) console.log(JSON.stringify(result));
  else if (!result.error) console.log(report(result));
  if (result.error) { process.exitCode = 2; console.error(`said-so: ${result.name}: ${result.error}`); }
}
