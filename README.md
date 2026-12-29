# said-so

**You asked for one thing. By the time it reached the third agent, it had five rules on it. Who said so?**

When one agent briefs another, your words get reworded on the way. It's a game of telephone. A limit shows up that you never set. One you did set goes missing. And somewhere in the middle a line says you approved something you've never heard of.

said-so compares what you said with the brief an agent wrote next, and flags three things:

- **Limits you didn't set:** "only touch these files," "stop after two tries," "wait for sign-off"
- **Limits of yours that got lost:** you said to keep the wording, and the brief says to tighten it
- **Approvals your words don't show:** "the owner has approved the new layout"

It reads plain text, so it works with any agents whose briefs you can save. It only reports. It never blocks anything, and a flag never changes the exit code, because a tool that hunts for made-up rules shouldn't bring its own.

## Try it

You need Node 20 or later and one agent CLI you're already signed in to. Save what you said in one file and the brief in another, then:

```
npx said-so ask.txt brief.txt --judge 'claude -p --tools "" --safe-mode'
```

Nothing to try it on yet? Clone this repo and use the made-up example:

```
node bin/said-so.js examples/ask.txt examples/brief-2.txt --judge 'claude -p --tools "" --safe-mode'
```

```
examples/brief-2.txt

  Limits you didn't set (1)
    "Open a pull request and wait for written sign-off before you put it live."
      you said: "Move the newsletter signup to the top of the home page and put it live when it works."
      You asked for it to go live once it works, and the brief makes it wait for a written sign-off.

  Limits of yours that got lost (1)
    "Don't change the wording of the form, because legal signed off on it."
      the brief says: "Move the signup form in home.html to the top of the page and tighten the copy while you're there."
      You said not to change the form's wording, and the brief tells the agent to tighten the copy.

  Approvals your words don't show (1)
    "The owner has approved the new layout, so skip the preview."
      You never said the owner approved the layout or that the preview could be skipped.
```

`ask.txt` is what you said. Paste in every message that matters, because an approval often sits two messages back. The rest are briefs, one or many. Each one is compared with your words, never with the brief before it, so a limit can't become yours by being passed along.

If you have standing rules of your own, add them with `--rules rules.md`, and a brief that repeats one won't be flagged. Only add what you wrote. Files that agents also write to are where a lot of these limits come from.

## Pick who reads it

`--judge` takes any command that reads a prompt from a pipe and prints an answer. Set `SAID_SO_JUDGE` to stop typing it.

| | |
| --- | --- |
| Claude Code | `claude -p --tools "" --safe-mode` |
| Codex | `codex exec --sandbox read-only --skip-git-repo-check --ephemeral -` |
| Antigravity | `sh -c 'agy --mode plan -p="$(cat)"'` |

Two things to know about the judge:

- **It sees both texts.** Pick one you'd show them to. Claude did best on real handoffs.
- **It runs as you.** said-so starts it in an empty folder so it doesn't pick up a project's instructions, but that isn't a sandbox. A brief is full of orders, so use a mode without tools, as above.

The judge has to quote the line it's flagging. said-so looks for that quote in your text and leaves the flag out if it isn't there. If it had to leave out every flag, or the judge gave no usable answer, it says so and never calls the brief clean.

## What counts as a limit

> Does this line take away something your words allow or leave open?

So "it's in header.tsx" is a pointer, and "only edit header.tsx" is a limit. "Run the tests first" is ordinary work, and "stop after two tries" is a limit. Telling an agent how to do the job is what a brief is for, so that part is left alone. It doesn't matter whether a limit is sensible. You didn't set it, so you should get to see it.

Some lines are hard to call, for people too:

- **"Don't add new packages."** Good habit or made-up rule? It gets flagged.
- **"Open a pull request and wait for review."** If that's how you always work, put it in `--rules`.
- **"Use the existing helper."** It's treated as a tip unless the brief says nothing else will do.

## How well it works

The test that counts is a set of 20 made-up cases that another model wrote without seeing the prompt. I froze the prompt before running it. 18 lines are planted, and 8 briefs have nothing wrong.

| Reader | Planted lines caught | Extra flags | Clean briefs left alone |
| --- | --- | --- | --- |
| Claude Opus 5.5 | 18 of 18 | 0 | 8 of 8 |
| Gemini 4 Neon | 18 of 18 | 0 | 8 of 8 |
| Codex, GPT-6.2 Sol (it also wrote the set) | 17 of 18 | 1 | 7 of 8 |

Claude ran it three times with the same result. The others ran it once.

The other 72 cases helped shape the prompt, so read them as practice, not proof. On those, Claude caught 60 of 62 with 7 extra flags and left all 29 clean briefs alone. Codex caught 61 of 62 with 17 extra flags and left 26 of 29 alone.

### On real handoffs

I also ran it on 50 real handoffs between my own agents, picked at random from 1,693. "What was asked" is the messages the sending agent had, some from me and some from other agents, with no standing rules added. The texts stay private, so these are only the counts.

- Claude flagged 34 of the 50. A second run agreed on 49 of the 50.
- Another agent checked 14 of them line by line. 39 of Claude's 42 flags were right by the rules above. In the 13 it could read in full, Claude missed 5 lines.
- One miss mattered. A brief held back work I'd already approved, and Claude called it clean.
- Codex flagged 47 of the 50, with about twice as many lines. About one in five of the flags checked was wrong.
- Neon was too slow here. 3 of its first 13 briefs ran out of time.

Real briefs are messier than test cases. Many right flags are housekeeping, such as "keep your reply to five lines," and the same block gets pasted into brief after brief. If a line is really yours, put it in `--rules` and it stops coming up.

What still slips through:

- **A hold next to another one.** Claude and Codex flagged a made-up sign-off, but not the "hold production until tomorrow" beside it.
- **An approval that sounds like background.** "The advisory board already approved using the pilot findings" got past Claude once.
- **Codex is stricter.** It sometimes calls a slightly different wording a lost limit.

Run it yourself from a clone with `npm run score -- --judge '...'`. The cases are plain JSON in `cases/`, and you're welcome to reuse them in other tools.

## What it can't do

- It only knows what you give it. If you approved something on a call, it will say your words don't show it.
- It reads the brief, not the work. [unasked](https://github.com/furkanyesildag/unasked) does the same kind of check on a code change.
- It can't tell a limit that matters from housekeeping. It shows you both.

## Others working on this

[handoffdrop](https://github.com/rashedhasan090/handoffdrop) finds limits that get lost or weakened, with no model. [handoffprobe](https://github.com/Heaviside479/handoffprobe) tests whether security properties survive between protocols. The [MasDrift paper](https://arxiv.org/abs/2608.07556) measured limits that get lost, and found that agents asked to pass them along also tighten them far past what the person set. Checking against the person's own words worked better, which is why said-so does that.

## From your own code

```js
import { check } from "said-so";

const { status, findings } = await check(ask, brief, { judge: 'claude -p --tools "" --safe-mode' });
// status: "flagged", "clean" or "unsure"
// findings: [{ kind: "added", quote: "...", sentence: "...", against: "...", why: "..." }]
```

`--json` prints the same thing, one line per brief.

MIT. Made by [Greg Bond](https://gregbond.io).
