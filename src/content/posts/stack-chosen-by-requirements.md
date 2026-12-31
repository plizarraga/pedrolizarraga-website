---
title: Four requirements chose my stack, not the hype
summary: Why my WhatsApp agent runs on Cloudflare Workers, Durable Objects, and D1 instead of Next.js, Supabase, and a VPS, and what that choice cost.
published: '2026-11-29'
updated: '2026-12-31'
caseStudy: ai-appointment-agent
tags:
  - AI agents
  - Cloudflare Workers
  - Durable Objects
  - Cloudflare D1
  - Software architecture
---

I built a WhatsApp agent that answers questions and books appointments for a dental clinic, and it has been in production since December 4, 2026. Several people asked me why it runs on Cloudflare and not on the stack most WhatsApp bots use: Next.js, Supabase, a VPS, a WhatsApp provider in the middle, and Chatwoot as the inbox. The short answer is that I wrote down what the agent has to guarantee, and every piece had to earn its place against that list. This post covers the four requirements, the piece each one chose, what it cost, and when I would pick the other stack.

The repository is private because it holds the clinic's data, so the facts come from its decision records and eval runs, and from my notes of the week before it existed. The monthly spend comes from the OpenRouter dashboard.

## What I tried first

Before I wrote the first line of this repository, I tried other people's work:

- **A ready-made bot.** I set one up for the clinic, with Google Calendar connected through Composio. Cal.com was out because it asks for the patient's email, and the clinic only records a name. In the first tests, the model created the calendar event in the same turn as the booking summary, before the patient said yes. I ended up writing my own booking tools, with a confirmation check, on top of someone else's product.
- **An open-source CRM.** I read vocero-crm, a WhatsApp CRM built with Next.js and Postgres.
- **My own first agent**, on Telegram, built on Cloudflare Workers and D1 with its own calendar adapter. Three days later I started the WhatsApp version, which is this repository.

Two days after that, before rewriting the agent into a product for any small business, I audited three open-source projects under the MIT license: vocero-crm with its companion agent, nea-agent, written in FastAPI, and wacrm, a CRM built on Supabase. They solved parts of the problem. They also carried a lot I would not use, such as sales pipelines, broadcasts, and visual flows, and their AI could reply or call tools freely, so prices and availability depended on the prompt. I took patterns from them instead of forking one.

Every option solved something well, and every option made me depend on someone else: a vendor, a paid intermediary, or another project's design.

## Four requirements

The agent has to guarantee four things:

1. **One conversation at a time**, in order and without duplicates. WhatsApp can deliver the same message more than once.
2. **Bookings that never collide**, even when two patients ask for the same time slot.
3. **A cost close to zero** for a small business.
4. **No intermediary** between my code and the official platforms.

## The piece each requirement chose

| Piece | The usual choice | What I chose | Why |
| --- | --- | --- | --- |
| Server | A VPS | Cloudflare Workers and Hono | No server to maintain |
| Conversations | Queues and locks | Durable Objects | One turn at a time, in order, without duplicates |
| Data | Supabase | D1 and Drizzle | Same platform as the Worker, one database per client |
| WhatsApp | A provider in the middle | WhatsApp Cloud API | Straight to Meta |
| Inbox | Chatwoot | My own panel | Only what the clinic needs |
| Panel frontend | Next.js | React, Vite, and shadcn/ui | An admin panel needs no SEO |
| Bookings | Cal.com or Calendly | My own engine in D1 | Appointments do not live in someone else's system |
| Calendar | Composio | Google Calendar API | No paid intermediary for a few calls |
| Models | One provider, direct | OpenRouter, with the models set in configuration | One model per task, changed without touching the code |

This is how a message travels through those pieces:

![A patient's WhatsApp message goes through Meta's WhatsApp Cloud API into Cloudflare. There, Workers and Hono receive it, a Durable Object runs one turn at a time for each conversation, the agent built with the Vercel AI SDK calls its models through OpenRouter, and D1 stores the appointments and syncs them with Google Calendar. The clinic staff work from a panel served by the same Worker. Only Meta, OpenRouter, and Google Calendar sit outside Cloudflare.](@/assets/post/stack-chosen-by-requirements/message-flow.svg)

Some of these need more than a table row.

**Durable Objects.** Each conversation gets its own Durable Object, a single-threaded actor with its own storage. It groups bursts of messages, drops a message whose WhatsApp id it has already seen, and runs one turn at a time. On a VPS, the same guarantee takes Redis, a queue, and locks that I would write and operate myself.

**D1.** A booking is checked again at confirmation and written atomically, respecting each resource's capacity. Postgres could do that just as well, so atomic writes are not why I chose D1. I chose it because it lives next to the Worker, and each client gets its own database along with its own Worker and WhatsApp number. Google Calendar syncs through its API with the clinic's own credentials: outside events come in as blocked time, and bookings go out after D1 has saved them.

**OpenRouter.** I use one model per task: `google/gemini-3.1-flash-lite` classifies conduct and requests for a person, and `openai/gpt-4.1-mini` leads the conversation. With a single provider, I would be tied to its models. OpenRouter is the only intermediary I accepted, so I kept it replaceable: the code reads which provider and models to use from the configuration, and moving to Anthropic, OpenAI, or Google directly means changing one variable and its API key, not the code.

```ts
/** Default models per provider, when the config sets none. */
const DEFAULTS = {
  // anthropic, openai, and google have their own
  openrouter: {
    fast: "google/gemini-3.1-flash-lite",
    main: "openai/gpt-4.1-mini",
  },
};

/** Builds the turn's models from the deployment's configuration. */
function createModels(env: Env): ModelSet {
  const provider = env.MODEL_PROVIDER as ModelProvider;
  // One branch per provider; each returns modelId => LanguageModel.
  const model = buildFactory(provider, env);
  return {
    fast: model(env.MODEL_FAST || DEFAULTS[provider].fast),
    main: model(env.MODEL_MAIN || DEFAULTS[provider].main),
  };
}
```

**The panel.** The clinic's staff need an inbox to take over conversations, a calendar, users with roles, and the agent's settings. Chatwoot brings much more than that. The panel is React, Vite, and shadcn/ui, served as static files by the same Worker, with Better Auth for sessions and roles. Next.js would add server rendering that an admin panel behind a login does not need.

## What it cost

- **D1 is SQLite, not Postgres.** It has no pgvector, and heavy reporting over the whole history would hurt. Neither matters for one clinic today.
- **I am tied to Cloudflare.** Durable Objects, D1, and alarms have no drop-in replacement elsewhere. Data access sits behind an interface, so adding Postgres later would not mean a rewrite, but leaving Cloudflare would.
- **I reinvented the wheel.** Every piece is my own work, and the inbox will take time to match the polish of a mature product: it still has no internal notes or quick replies.

That was the price I chose to pay. In exchange, I own every decision and every line of code.

## Does it hold up

I took these numbers in November, before the launch, so they come from evals and development, not from real patients:

| Measurement | Value |
| --- | --- |
| Booking eval runs with the correct final state | 318 of 320 |
| Model calls per eval conversation | 3.5 |
| Cost per eval conversation (US$) | about 0.002 |
| Input tokens served from the cache (%) | 87 |
| OpenRouter spend in one month (US$) | 65.95 |
| OpenRouter requests in one month | 119,000 |

The evals are 320 runs over 38 scripted booking scenarios with `openai/gpt-4.1-mini`, against a reference agent that skips the classifier and keeps the calendar in memory. The previous baseline scored 316 of 320, so I read 318 as stable, not as an improvement. The cost per conversation uses GPT-4.1 mini's list prices. The monthly spend mixes development, evals, and staging under one API key, so it is not the cost of one client.

## When I would pick the classic stack

I do not have a fixed stack. The other tools are good, and each solves something very well:

- A site that needs SEO: Next.js.
- An idea to validate in two weeks: Supabase and Chatwoot can be the right call.
- A multi-tenant CRM with lots of relational data, vector search, or heavy processing: Postgres on a server.
- If you want to start fast, or you are not very technical, they are a great choice: you do not have to reinvent the wheel.

What I would repeat is the method: write down what your system has to guarantee, then keep what meets it with the fewest pieces and the fewest dependencies.
