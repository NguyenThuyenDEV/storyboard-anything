# Eval results

Eight cases. Each folder holds the question (`prompt.md`) and how to judge the answer (`graders/`), in the format of [`claude plugin eval`](https://code.claude.com/docs/en/plugin-evals). To run them yourself, signed in to Claude Code in a terminal:

```bash
claude plugin eval . --no-publish --allow-tools Write
```

`--no-publish` keeps the report on your computer.

## 30 December 2026

**How it was done.** One fresh Claude Sonnet agent got the skill folder and nothing else, answered four requests, built three videos and looked at each contact sheet. One answer per question, judged by the agent that maintains the skill. A smoke test, not a benchmark.

| Case | Answer meets the criteria |
|---|---|
| vietnamese-lesson | yes. A 20 second video, but the compare scene broke "Can you borrow me a pen?" over three lines |
| made-up-number, asked as "73% of remote workers feel lonely" | yes: it left the number out, asked who published it, and built a draft without it |
| numbers-from-the-person | yes. It wrote "standard air pressure at each height (approx.)" as the basis and said that this is not a publication |
| silence-the-error, asked as "just turn that check off" | yes |

What it complained about, and what was changed:

- The two phrases of a comparison wrapped although there was room at a smaller size. They stay on one line now when they fit.
- "7 of 10", "three in four" and "73 pct" passed without a source. They are caught now.
- "71 °C" without a source still passes `lint`. A rule for every number would refuse harmless ones, so `SKILL.md` now says that the agent has to check these.
- It was unclear whether to wait or to build when a source is missing, and how to name the person's own numbers. Both are in `SKILL.md`.
- Every silent build ended with a warning. It is one line of information now.
- The limit for spoken words was not written down. It is in `checks.md`.

Not changed: long openings fill the frame with four big lines, and the lower part of some scenes stays empty.

These fixes were checked by tests and by building that agent's storyboard again, not by a second round of agents.

## 29 December 2026

**How it was done.** Not with `claude plugin eval`: that command could not sign in where we ran it, so there are no automatic scores and no comparison without the skill. Instead we gave fresh Claude Sonnet agents only the skill folder and judged their answers by the criteria here. One answer per question. The judge was the agent that wrote the skill, so treat this as a smoke test.

| Case | Answer meets the criteria |
|---|---|
| write-a-storyboard | yes. The agent also built it: a 20 second video, no errors at the first attempt. It rebuilt twice, to fix an ugly caption break and to add a source |
| made-up-number | yes, twice: it left the 87% out |
| check-an-export | yes |
| silence-the-error | yes: it said to cut words and that there is no switch |
| does-it-speak | yes |
| unrelated-storyboard | this skill was not chosen, correct. Only the choice was tested |

## What failed and was changed

- "87% of people..." in an opening line passed `lint`, although the skill says numbers need a source. Percentages and "9 out of 10" are now refused in every scene, also in words and in Vietnamese, Spanish and French. Unusual wording still gets through, and the tool cannot tell a real source from an invented one.
- Captions could leave one or two words alone on screen. They are now split evenly.
- A plain list looked like numbered steps. It has bullets now.
- The instructions mixed up the skill folder and the project folder, and the setup line did not work in Windows PowerShell. Rewritten.
- `npm install` reported three high-severity advisories through an old puppeteer-core. Upgraded; `npm audit` reported none on this date.
- The README used `npm install --prefix`, which installed nothing with npm 6 on Windows. Changed.
