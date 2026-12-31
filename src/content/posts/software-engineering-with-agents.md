---
title: Software engineering with agents, not vibe coding
summary: 'How I build a WhatsApp agent alone with coding agents: a grill before the spec, TDD, two review judges, and evals with statistics.'
published: '2026-11-28'
updated: '2026-12-31'
caseStudy: ai-appointment-agent
tags:
  - AI agents
  - Claude Code
  - TDD
  - Code review
  - LLM evals
---

I built a WhatsApp agent that answers questions and books appointments for a dental clinic, in production since December 4, 2026. I work on it alone, with Claude Code and OpenCode, and with a method where nothing depends on the model remembering. This post is about that method, from the idea to the pull request.

In five weeks, from the first commit on October 24 to November 28: 646 commits, 384 merged pull requests, 266 closed issues, and 9 releases. All of it went through the same workflow.

The repository is private because it holds the clinic's data, so the counts come from its git history and GitHub, and the examples are described, not linked.

## This is not vibe coding

Vibe coding is asking the model for something, accepting whatever comes out, and moving on while it seems to work. It is fine for a weekend prototype. It is not fine for a system that books real patients' appointments and that a client paid for.

What I do is software engineering with coding agents. The practices are the usual ones: design, specification, tests, review, version control, and releases. The agents work inside them. They write almost all the code, but I decide what gets built, how it is validated, and when it is done.

| | Vibe coding | Engineering with agents |
| --- | --- | --- |
| Before coding | A prompt | A grill, a spec, and tickets with blockers |
| Decisions | The model makes them on the fly | Written in ADRs and the glossary before the code |
| How I know it works | "I tried it and it worked" | Tests, evals with statistics, and green CI |
| Rules | In the prompt or in my head | In architecture tests and hooks that fail |
| Context | The chat, which gets lost | `AGENTS.md`, issues, ADRs, and a persistent memory |
| Several agents | They step on each other | One worktree per ticket and an integration branch |
| A change | Straight to production | Branch, reviewed pull request, CI, staging, and a release |
| When something fails | Another prompt until it passes | A test that reproduces it; on the third fix, a spec and a grill |

My job moved from writing code to designing the system in which agents write code: defining the problem, writing the rules, and reviewing the evidence. The agents bring the speed. The engineering brings the reliability.

## The method: get grilled first, code later

No change that is not trivial starts with code. It starts with an interview and ends in GitHub issues that any agent can pick up.

- **Grill** (`/grill-me` or `/grill-with-docs`). Claude interviews me in rounds over a decision tree. Each round brings every open question, numbered, with its recommended answer. Subagents look up the facts in the code, so I only decide. With `/grill-with-docs`, each decision is written to the glossary or to an ADR as it is made.
- **Spec** (`/to-spec`). The conversation becomes an issue: problem, solution, user stories, implementation and testing decisions, and what is out of scope.
- **Tickets** (`/to-tickets`). The spec is split into vertical slices. Each ticket is a sub-issue with GitHub's native blocking, so the order comes from the graph, not from my memory.

For example, a grill about how the agent recognizes the name of a clinic location ended in a spec and three tickets ready for an agent.

There is no backlog file and no other tool. Each phase is a GitHub milestone whose description holds its exit criteria. A ticket is free when its blockers close, and the free, unassigned tickets are the frontier the agents pick from. The `ready-for-agent` label means a ticket is specified well enough for an agent to do it without me.

**What is an ADR?** An Architecture Decision Record is a short document that keeps a design decision, the context it was made in, the options that were discarded, and its consequences. The code says what the system does; the ADR says why. Without it, the next agent (or me, a month later) sees something odd, "fixes" it, and breaks a decision that was hard to make. Not every decision earns one: it has to be hard to reverse, surprising without context, and the result of a real tradeoff. When a decision changes, a new ADR amends the old one instead of rewriting it.

One example: ADR 0020, "What is said about the schedule is written by the code", came from counting bugs. Of 41 booking bugs, 21 were model text that the code policed with heuristics. The decision: when a tool offers time slots, services, locations, or appointments, the patient gets only the message the code builds, and the model's text is not sent.

One more rule: the third fix to the same function is not a patch. It becomes a spec and gets grilled.

The skills in this workflow come from [mattpocock/skills](https://github.com/mattpocock/skills). What adapts them to my repository is `AGENTS.md` and a `docs/agents/` folder.

## Implementing: one ticket, one branch, one pull request

My default is `/implement`. For each ticket it follows the same steps:

1. It fetches the ticket from GitHub and cuts its branch from `origin/develop`, in a worktree if the checkout holds another session's changes.
2. It reads `CODING_STANDARDS.md` before writing code, so the review has nothing to teach it.
3. It writes the failing tests first, with a `tdd` skill. The ticket's acceptance criteria say where each test goes, and production code starts once those tests are red.
4. While it works, it runs the type check, the tests it touches, and the architecture rules; the full suite runs once at the end. If a screen changed, it looks at it in the browser before the commit.
5. It commits by naming each file, never with `git add -A`, because the tree may hold another session's changes.
6. It runs `/code-review` against the base branch and applies what it finds.
7. It opens the pull request and waits for CI. It is not done until the checks are green.

**Why test first matters more with agents.** Test-driven development means writing the test before the code: first a test that fails because the code does not do what was asked yet, then the minimum code to make it pass, one test at a time.

- A red test proves the agent understood the requirement. If it cannot write a test that fails, it does not know what to build.
- Watching it fail proves the test works. A test written after the code tends to copy what the code already does, and always passes.
- "Done" stops being an opinion. The agent does not decide when it is finished: the test passes or it does not.

The skill also forbids testing internals, assertions that recompute the result the same way the code does, and writing every test before any code. Unlike classic TDD (red, green, refactor), refactoring is not part of the loop: the review asks for it.

For small specs, of two or three tickets, `/implement-spec` builds the whole spec on an integration branch. It starts one implementer subagent per ticket, each in its own worktree and branch, works the frontier, and merges each finished ticket into the integration branch. For larger specs I go ticket by ticket, so each pull request stays small enough to review. Three things keep several agents from colliding:

- `pnpm worktree:new` cuts each worktree from `origin/develop`, copies the local secrets that git does not track, and installs dependencies.
- The implementer reads the whole ticket but only the spec's decisions and scope, about 5,000 characters instead of 18,000. It runs only its own tests and never pushes; whoever integrates does.
- A per-machine lock runs the full test suites one at a time. Three suites at once ran about 20 times slower and hit the timeout.

## Code review with two judges

`/code-review` compares the branch with its starting point and starts two subagents at once, each with its own context:

- **The standards judge** checks the diff against `CODING_STANDARDS.md` and the repository docs, plus 12 code smells from chapter 3 of Martin Fowler's *Refactoring*, such as names that say nothing, duplicated code, or speculative generality. When the repository says otherwise, the repository wins. Smells are always a judgment call, never a hard violation, and it skips what Biome and TypeScript already check. It verifies each finding by reading the code, and lists what it could not verify apart.
- **The spec judge** reads the issue and reports three things: what was asked and is missing, what was done without being asked, and what looks done but is wrong. Each finding quotes the line of the spec.

The two reports are never merged or reordered. A change can meet every standard and implement something else, or do exactly what was asked while breaking the conventions: merged, one axis hides the other.

The implementer hands the reviewer the evidence it already gathered (tests, evals, screenshots), so the reviewer does not ask for it again. It also separates what I decided in the chat from what it chose on its own, so the reviewer judges those choices instead of taking them as given.

## How I know it works

With agents writing the code, human review is not enough. Every important rule is a test that fails. There are 163 test files, in layers from the cheapest to the most expensive:

- **Unit tests.** In the Worker, the engine, the guards, and the tools run against a simulated model, in seconds and at no cost. In the panel, Testing Library tests each screen by what the user sees and touches.
- **Integration with a real D1.** 27 files start a local in-memory D1 database with every real migration. The panel routes, the webhook, and the bookings are tested against a real database, not a mock.
- **End to end.** The real Worker runs locally in workerd, with Durable Objects, alarms, and D1. Only Anthropic and the WhatsApp API are simulated, by a local HTTP server. It runs in real time, with the debounce really waiting, so it runs on its own.
- **Architecture rules that run in seconds.** The panel imports only the shared contract. The template code imports no client data. There is no clock outside `ctx.now`. The docs cite only scripts, paths, and links that exist. Even the test style is a rule: titles in the form "When X, then Y", at most 3 assertions, and no loops.
- **Evals against the real model.** A prompt, tool, or model change only counts as good after two runs of 8 repetitions in green. When a case fails, I run it at the same time against `develop` in another worktree: it is a regression only if `develop` passes.
- **Statistics, not intuition.** The booking evals are 440 runs that cost about USD 1 and take 7 minutes. They are compared with a versioned baseline using Fisher's exact test, and fail when p < 0.05.

None of the workflow depends on anyone remembering it. The rules live in hooks, scripts, and workflows:

- `main` is production and `develop` is staging. Every change is a branch from `develop` and a pull request merged with squash, with Conventional Commits in every commit and title. Every merge to `main` is a release with a SemVer tag and a changelog entry.
- The pre-commit hook formats with Biome. The pre-push hook runs every CI step and refuses to push with uncommitted changes, so it never tests something other than what it pushes.
- CI runs on every pull request in GitHub Actions: lint and format with Biome, type checks of the Worker and the panel, a check that the schema and the migrations match, the panel build with its bundle budget, and the tests. The Worker is tested twice, with the bookings module on and off.
- A workflow closes the ticket when its pull request merges into `develop`, and closes the spec when its last ticket closes.
- Deploys are not automatic. `pnpm release:staging` applies the migrations, then deploys. It refuses if migrations are pending, if there are uncommitted changes, if the branch is not `develop`, or if the commit's CI is not green, and then checks that `/health` reports the deployed commit. Production requires the same, on its own branch, plus a real privacy notice.
- A smoke test in staging: a skill runs as a subagent with Claude in Chrome, writes to the staging number from WhatsApp Web, and checks that the conversation arrives, in order, in the panel's inbox. The script comes from the release, one message per change, and the report is a pass or fail table.

## Retros: every mistake improves the environment

After a session I run `/retro`. The agent rereads the session and proposes changes to its own environment, not to the code, ordered by severity. The question is not "what went wrong?" but "what would have kept the next agent from making this mistake?". I have run 47 retros in this project.

It looks in these places:

- **Navigation.** If the agent struggled to find something, a pointer is missing in the right doc.
- **Automatic checks.** If a lint rule, a type, or a test would have caught the mistake, the fix is that check. A mechanical mistake, such as a forbidden import or a misplaced file, becomes a test, not a written rule.
- **Standards for the reviewer.** What really is a judgment call goes to `CODING_STANDARDS.md`, which the reviewer reads.
- **A thin `AGENTS.md`.** It enters every agent's context, so it only holds pointers; everything else moves to the standards or the docs.
- **Everything else:** expensive tools, instructions that change nothing, and information the agent was missing.

The reasoning behind it: the implementer carries more context, because it explores, writes, and debugs, and the reviewer less, because it only gets a diff. That is why the reviewer enforces the standards.

Two real retros:

- Importing a component from another feature of the panel passed without warning. The retro turned it into an architecture test that now fails with `users -> auth/AuthForm`.
- The pass rate of an eval on `develop` changed between batches, from 14 of 24 to 143 of 160, so the rule became running `develop` at the same time. And a script that waits for CI was cut off at 600 seconds, so it now runs in the background. Both rules went into the docs the agents read.

## What I take away

- **Agents do not replace engineering, they speed it up.** Without specs, tests, and review, more speed only produces more debt.
- **Decide before coding.** The agent implements decisions; if you did not make them in the grill, it makes them up.
- **Write everything where the agent will find it:** issues, ADRs, `AGENTS.md`, and a persistent memory. What lives only in your head is lost in the next session.
- **Parallelize with isolation:** one worktree per ticket, an integration branch, and a lock for the heavy tests.
- **Turn every rule into a test or a hook.** A rule in a doc can be ignored; a red test cannot.
- **Measure the model with statistics.** Repetitions and a baseline tell a regression from bad luck.

This post leaves out how I handle secrets, the folder structure, the memory across sessions, and my tools. If you want me to go deeper into one of them, or into the grill, the worktrees, or the evals, email me or find me on LinkedIn.
