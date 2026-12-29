import { parse, prompt, run, verify } from "./judge.js";

/**
 * Compares what a person said with the brief an agent wrote next.
 * `judge` is a command that reads a prompt from a pipe and prints an answer. `rules` are standing rules the person wrote.
 *
 * status is "flagged", "clean", or "unsure" when the judge flagged something but none of its quotes are in the text.
 */
export async function check(ask, brief, { judge, rules = "", runner = run } = {}) {
  if (!judge) throw new Error("needs a judge, a command that reads a prompt from a pipe");
  if (!ask.trim()) throw new Error("the ask is empty");
  if (!brief.trim()) throw new Error("the brief is empty");
  const { findings, unsupported } = verify(parse(await runner(judge, prompt(ask, brief, rules))), ask, brief);
  return { status: findings.length ? "flagged" : unsupported.length ? "unsure" : "clean", findings, unsupported };
}
