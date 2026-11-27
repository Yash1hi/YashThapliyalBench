# YashThapliyalBench

A small agentic-coding benchmark that runs the same Claude Agent SDK harness against **Haiku 4.5**, **Opus 4.6**, and **Opus 4.7** — holding the system, tools, prompts, and workspace setup constant so the only independent variable is the model.

Companion repo for the blog post **["Opus 4.7 Became Unbelievably Better at Web Design"](https://yashthapliyal.com/blog/opus-4-7-web-design)**.

## What's in here

- **`fixtures/`** — four task definitions the agents are graded on:
  1. `task-1-palindrome` — Unicode-aware palindrome check (12 `node:test` cases)
  2. `task-2-csv-parser` — RFC-4180-ish CSV parser (9 `node:test` cases)
  3. `task-3-debug-sort` — three-bug merge sort to fix (8 `node:test` cases)
  4. `task-4-personal-site` — research Yash Thapliyal, build a personal website from scratch
- **`src/`** — the eval runner:
  - `eval.ts` — drives `@anthropic-ai/claude-agent-sdk`, resets per-model workspaces, scores with `node --test` or an `index.html` existence check, and creates Scorecard records via `runAndEvaluate` with the per-testcase `otelLinkId` plumbed through `OTEL_RESOURCE_ATTRIBUTES` so the trace merges into the SDK record.
  - `setup.ts` — idempotent Scorecard bootstrap (Testset → Testcases → System → Versions → three AI metrics).
  - `rescore-sites.ts` — reads workspace output + re-runs metrics without invoking the agent again.
  - `restore-sites.ts` — pulls generated HTML/CSS/JS back out of Scorecard records into disk.
  - `site-utils.ts` — link-aliveness probe and site bundling.
  - `reset.ts`, `tasks.ts`, `config.ts` — plumbing.
- **`sites/`** — the three generated personal-site outputs from the run the blog discusses, each with its merged Scorecard OTel trace:
  - `sites/opus-4-7/` — `index.html` + `style.css` + `script.js` + `trace.json` + `RUN.md`
  - `sites/opus-4-6/` — same layout
  - `sites/haiku-4-5/` — `index.html` + `trace.json` + `RUN.md`

## View the three generated sites

Each is static — open `sites/<model>/index.html` in a browser, or run a local HTTP server for proper asset resolution:

```bash
python3 -m http.server --directory sites/opus-4-7 8081
python3 -m http.server --directory sites/opus-4-6 8082
python3 -m http.server --directory sites/haiku-4-5 8083
```

Then open `localhost:8081`, `:8082`, `:8083` side-by-side.

## Traces

Every `sites/<model>/trace.json` is the raw OTel span tree captured by Scorecard for that agent session — every `claude_code.llm_request`, every `claude_code.tool` call with inputs/outputs, every status update, nested under a `Session Root`. Span counts:

| | Opus 4.7 | Opus 4.6 | Haiku 4.5 |
|---|---:|---:|---:|
| LLM calls | 25 | 48 | 20 |
| tool executions | 12 | 32 | 11 |
| total spans | 62 | 145 | 54 |

You can also view them with the full Scorecard UI (inputs/outputs, cost, latency per span, conversation view):

- Opus 4.7 → https://app.scorecard.io/projects/1231/runs/183893
- Opus 4.6 → https://app.scorecard.io/projects/1231/runs/183901
- Haiku 4.5 → https://app.scorecard.io/projects/1231/runs/183922

## Reproduce the benchmark

### Prerequisites

- Node ≥ 20.6
- `ANTHROPIC_API_KEY`
- A Scorecard API key (`ak_...`) and a Scorecard Project ID — [docs](https://docs.scorecard.ai/)

### Install + configure

```bash
npm install
cp .env.example .env
# fill in ANTHROPIC_API_KEY, SCORECARD_API_KEY, SCORECARD_PROJECT_ID
```

### Bootstrap Scorecard resources (one time, idempotent)

```bash
npm run setup
```

This creates — or re-syncs — a Testset with the four testcases, a System with two Versions (`opus-4-6`, `opus-4-7`, `haiku-4-5`), and three AI metrics (**Tests pass**, **Design quality**, **Biographical accuracy**). The printed IDs go into `.env`.

### Run the eval

```bash
npm run eval:4-7    # Opus 4.7
npm run eval:4-6    # Opus 4.6
npm run eval:haiku  # Haiku 4.5
```

Each command creates a Scorecard Run tagged with the matching System Version, generates records with the full trace merged in, and scores them with all three metrics. The four task-4 websites land at `workspace/<model>/task-4-personal-site/`.

### Useful extras

```bash
npm run reset                                  # wipe workspace/ and re-seed from fixtures
npm run rescore                                # re-run metrics against existing workspace/ sites (no agent calls)
npm run restore -- <runId>:<label> ...         # pull previously-generated HTML/CSS/JS out of Scorecard records
```

## How the eval is wired (short version)

- **Agent harness**: `query()` from `@anthropic-ai/claude-agent-sdk` with a constrained toolset (`Bash`, `Write` for code tasks, plus `WebSearch`, `WebFetch` for the website task). Reads happen through `cat` because the Read tool injects a malware-refusal reminder that derails the agent on code tasks.
- **Tracing**: Scorecard's OTel endpoint is wired through the Agent SDK's `env` option. Each testcase gets a unique `otelLinkId` that's placed in `OTEL_RESOURCE_ATTRIBUTES` as `scorecard.otel_link_id=...`. Scorecard then merges the full span tree into the SDK record.
- **Grading**: code tasks run `node --test test.mjs` post-agent for ground truth. The website task checks `index.html` exists and bundles the HTML/CSS/JS + link-aliveness report into `outputs` so the Design and Biographical-accuracy AI metrics can score it.
- **Same-everything**: the only variable across the three runs is `options.model`. Prompts, tools, `maxTurns`, `permissionMode`, system prompt (save for a single interpolated model-id string), tracing config, testcase inputs, and grading logic are identical.

## License

MIT
