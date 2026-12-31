---
title: 21 of 41 booking bugs came from the model's text
summary: My WhatsApp agent kept saying things about the calendar that were not true. I stopped adding checks and let the code write those messages.
published: '2027-01-21'
caseStudy: ai-appointment-agent
tags:
  - AI agents
  - Software design
  - TypeScript
  - LLM evals
---

How many checks do you add before you admit the design is wrong? In my WhatsApp agent for a dental clinic, one check grew four times in three days: it compared the service, then the location, the day, and the time. The next bug was already waiting.

This post covers how I found the cause, the three options I had, what the fix cost, and where I later made exceptions. The repository is private because it holds the clinic's data, so the code below is simplified and translated. The numbers come from its decision records and test runs, all from November 2026, before the agent went to production on December 4.

## What the model could still do

In [an earlier post](/blog/state-machine-to-guarded-agent) I described how booking moved out of the model. The code sends the open times as a WhatsApp list, the contact taps one, and the code saves the appointment. The model does not take part in that step.

I had left one thing in its hands: the text that went with the list. The model wrote the message and the code attached the times below it. That text could be wrong in ways the list was not. In one case, the list offered 11:00 and the model wrote that 10:00 was free. It had not checked the calendar.

So I had code that read the model's sentences before sending them. It looked for times, days, services, and locations, and compared them with the list the contact had open:

```ts
/** What the model's text contradicts in the open list, if anything. */
type Conflict = "location" | "service" | "day" | "time";

function findConflict(text: string, offer: Offer): Conflict | null {
  if (namesOtherLocation(text, offer)) return "location";
  if (namesOtherService(text, offer)) return "service";
  if (namesOtherDay(text, offer)) return "day";
  if (namesOtherTime(text, offer)) return "time";
  return null;
}
```

Each line of that function answers a bug. Each helper has its own bugs, because people, and models, can name a day or a time in many ways.

## Counting before the next fix

Before writing another check, I went back through the booking bugs and sorted them by cause. There were 41, and 21 of them were about text the model wrote and the code tried to watch or correct:

| Where the bug was | Bugs |
| --- | --- |
| The check that blocks unsupported claims about the calendar | 10 |
| The comparison between the text and the open list | 5 |
| Correct replies blocked by mistake | 3 |
| Text that repeated or contradicted the list below it | 3 |

The taps told a different story. In three days of staging, 82 of 146 turns were taps, and none of them had a bug in the action itself. The part written in code worked. The part that broke was the code reading prose.

## Three options

| Option | Result |
| --- | --- |
| Keep adding checks | Free text has no last case: after covering four kinds of conflict, the next bug was another way to name a location |
| Save more state about the booking | It did not address the cause: the bugs from lost state were already fixed |
| Let the code write every message about the calendar | It removes checks instead of adding them; the model's text next to a list is lost |

I picked the third. The model still reads the message, understands "Thursday afternoon", and asks for the right search. What the contact reads about the calendar comes from the code.

## What changed in the code

The rule fits in a few lines. If a tool attached a message in this turn, that message is the whole reply:

```ts
if (attached) {
  return {
    messages: [attached],
    // Logged, never sent: it counts how often text is lost.
    unsentText: modelText,
  };
}

// No list in this turn: the text goes through the guards.
return checkReply(modelText);
```

A search with no open times also answers with a fixed text. And when the model talks about open times without a list, the guard blocks the reply and the turn runs once more, this time with a calendar search as the required first step.

The guard did not disappear, but its job got simpler. It used to decide whether a claim about the calendar was supported. Now it blocks all of them, because a supported one never arrives as the model's text. `findConflict` and everything that used it were deleted. The change went in as four pull requests that removed 764 lines of source and added 563, comments included.

## What it cost

**Half of a double question gets lost.** If you ask "do you have parking, and what is open on Thursday?", you get the times for Thursday. The answer about parking is not sent, and you have to ask again. Saving it would mean deciding which part of the text talks about the calendar, and that is the check I was removing.

**The agent sounds less warm.** A fixed message is correct, and it is the same every time.

**The tests did not improve.** I built a prototype and ran it against the previous version, with a real model, `openai/gpt-4.1-mini`, and 440 simulated conversations. In 320 of them the contact follows the normal path:

| | Before | Prototype |
| --- | --- | --- |
| Correct conversations, of 320 | 316 | 318 |
| Conversations with a serious error, of 320 | 1 | 0 |
| Model calls per conversation | 3.5 | 3.5 |
| Turns that had to run again, in all 440 | 23 | 38 |

The difference between 316 and 318 is noise, so I do not claim the agent got better. The last row did get worse. Most of those extra turns come from one kind of contact, the one who keeps typing and never taps: that conversation went from 5.6 to 8.0 model calls.

What I got was the same result with less code to maintain, and one kind of bug that can no longer happen next to a list.

## Where I made exceptions

The rule was strict on purpose, and two cases did not fit.

The first was the clinic's address. The model invented parts of it, so in November I applied the same rule and let the code send the address alone. The log of unsent text showed the problem: in staging, people often asked for the address and the opening hours together, and the hours were lost. Since December 1, the code sends the address and the model's text follows in a separate message, after passing the guards.

The second was people who arrive from an ad. Since December 22, their first reply can show the days with open times. They did not ask for them, so sending only a list would ignore what they wrote. The model answers them and the code adds the days below.

In both cases the code still writes the fact that can be wrong. Lists of times that the contact asked for still go alone.

## The rule I kept

The same day I made this decision, I added a line to the instructions of the repository: the third fix on the same function or rule is not a patch. It stops, and the design gets reviewed first.

It would not have told me what to change. It would have made me count the bugs sooner.
