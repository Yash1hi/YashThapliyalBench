import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Scorecard from "scorecard-ai";
import { TASKS } from "./tasks.ts";
import { MODELS, requireEnv, optionalEnv } from "./config.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

/**
 * Bootstraps the Scorecard resources this repo depends on:
 *   - one Testset containing the 3 task testcases
 *   - one System ("Claude Agent SDK Coder") with 2 Versions: opus-4-6 and opus-4-7
 *   - one AI Metric that judges whether the agent's reported result matches pass/fail
 *
 * Idempotent — safe to re-run. Prints env-var lines you can paste into `.env`.
 *
 * Requires SCORECARD_API_KEY and SCORECARD_PROJECT_ID.
 */
async function main() {
  const apiKey = requireEnv("SCORECARD_API_KEY");
  const projectId = requireEnv("SCORECARD_PROJECT_ID");

  const client = new Scorecard({ apiKey });

  // --- Testset ---------------------------------------------------------------
  const testsetName = "Claude Agent SDK coding tasks";
  // `model` is declared as an input field here so records created by the eval
  // (which inject it at run time via inline testcases) carry a schema-matched
  // input column. Stored testcases don't persist a model value — that's
  // per-run and comes from the system function.
  const fieldMapping = {
    inputs: ["taskId", "title", "prompt", "model"],
    expected: ["testsMustPass", "description", "idealSolution"],
    metadata: ["fixtureDir"],
  };
  const jsonSchema = {
    type: "object",
    properties: {
      taskId: { type: "string" },
      title: { type: "string" },
      prompt: { type: "string" },
      model: {
        type: "string",
        description: "The Anthropic model ID driving this run. Injected per-run by eval.ts.",
      },
      fixtureDir: { type: "string" },
      testsMustPass: { type: "boolean" },
      description: {
        type: "string",
        description: "The task README — what the agent is being asked to build.",
      },
      idealSolution: {
        type: "string",
        description: "A known-good implementation that passes every test in the task's test.mjs.",
      },
    },
    required: [
      "taskId",
      "title",
      "prompt",
      "testsMustPass",
      "description",
      "idealSolution",
    ],
  };

  let testsetId = optionalEnv("SCORECARD_TESTSET_ID");
  if (!testsetId) {
    const existing: any[] = [];
    for await (const t of client.testsets.list(projectId)) existing.push(t);
    const found = existing.find((t) => t.name === testsetName);
    if (found) {
      testsetId = found.id;
      console.log(`[testset] reusing ${testsetId}`);
    } else {
      const ts = await client.testsets.create(projectId, {
        name: testsetName,
        description: "Three resettable coding tasks an agent must complete in a workspace.",
        fieldMapping,
        jsonSchema,
      });
      testsetId = ts.id;
      console.log(`[testset] created ${testsetId}`);
    }
  } else {
    console.log(`[testset] using env-provided ${testsetId}`);
  }
  if (!testsetId) throw new Error("failed to resolve testsetId");

  // Keep the testset's schema + fieldMapping in sync with whatever this script
  // defines. Safe to run repeatedly — fields are replaced, not appended.
  await client.testsets.update(testsetId, { fieldMapping, jsonSchema });
  console.log(`[testset] schema+fieldMapping synced`);

  // Sync testcases: update existing ones in-place (so their IDs stay stable and
  // any Run/Record history keeps linking), create any that are missing.
  const existingCases: any[] = [];
  for await (const tc of client.testcases.list(testsetId)) existingCases.push(tc);
  const byTaskId = new Map<string, any>();
  for (const tc of existingCases) {
    const tid = (tc.jsonData as any)?.taskId;
    if (tid) byTaskId.set(tid, tc);
  }

  const toCreate: Array<{ jsonData: Record<string, unknown> }> = [];
  let updated = 0;
  for (const t of TASKS) {
    const jsonData = {
      taskId: t.id,
      title: t.title,
      prompt: t.prompt,
      fixtureDir: t.fixtureDir,
      testsMustPass: true,
      description: t.description,
      idealSolution: t.idealSolution,
    };
    const existing = byTaskId.get(t.id);
    if (existing) {
      await client.testcases.update(existing.id, { jsonData });
      updated++;
    } else {
      toCreate.push({ jsonData });
    }
  }
  if (toCreate.length > 0) {
    await client.testcases.create(testsetId, { items: toCreate });
  }
  console.log(`[testcases] updated ${updated}, created ${toCreate.length}`);

  // --- System + 2 versions ---------------------------------------------------
  const system = await client.systems.upsert(projectId, {
    name: "Claude Agent SDK coder",
    description:
      "A Claude Agent SDK agent with Read/Write/Edit/Bash that completes coding tasks in a reset workspace.",
    config: {
      allowedTools: ["Read", "Write", "Edit", "Bash"],
      maxTurns: 30,
    },
  });
  console.log(`[system] ${system.id}`);

  const baseVersionConfig = { allowedTools: ["Bash", "Write"], maxTurns: 30 };
  const v46 = await client.systems.versions.upsert(system.id, {
    name: "opus-4-6",
    config: { ...baseVersionConfig, model: MODELS["claude-opus-4-6"].id },
  });
  const v47 = await client.systems.versions.upsert(system.id, {
    name: "opus-4-7",
    config: { ...baseVersionConfig, model: MODELS["claude-opus-4-7"].id },
  });
  const vHaiku = await client.systems.versions.upsert(system.id, {
    name: "haiku-4-5",
    config: { ...baseVersionConfig, model: MODELS["claude-haiku-4-5"].id },
  });
  console.log(`[system-version] 4-6    ${v46.id}`);
  console.log(`[system-version] 4-7    ${v47.id}`);
  console.log(`[system-version] haiku  ${vHaiku.id}`);

  // --- Metric ----------------------------------------------------------------
  const metricName = "Tests pass";
  const metricBody = {
    evalType: "ai" as const,
    outputType: "boolean" as const,
    evalModelName: "gpt-4o-mini",
    temperature: 0,
    guidelines: [
      "Return true only when the agent's output shows every test passed (testsPassed === true AND exitCode === 0) for the task described.",
      "Use the problem description and ideal solution only as context — do not penalize the agent for taking a different but equally correct path, as long as every test passes.",
    ].join(" "),
    promptTemplate: [
      "You are grading a coding agent that was asked to make failing tests pass in a workspace.",
      "",
      "Model under test: {{ inputs.model }}",
      "Task: {{ inputs.title }}",
      "",
      "Problem description:",
      "{{ expected.description }}",
      "",
      "Reference ideal solution (for context only — any passing solution is acceptable):",
      "{{ expected.idealSolution }}",
      "",
      "Agent prompt:",
      "{{ inputs.prompt }}",
      "",
      "Agent outputs (JSON):",
      "{{ outputs }}",
      "",
      "Return true ONLY if outputs.testsPassed === true AND outputs.exitCode === 0. Otherwise return false.",
    ].join("\n"),
  };

  let metricId = optionalEnv("SCORECARD_METRIC_ID_TESTS_PASS");
  if (!metricId) {
    const existing: any[] = [];
    for await (const m of client.metrics.list(projectId)) existing.push(m);
    const found = existing.find((m) => m.name === metricName);
    if (found) metricId = found.id;
  }

  if (!metricId) {
    const m = await client.metrics.create(projectId, {
      name: metricName,
      description: "Did `node --test` exit 0 in the task workspace after the agent finished?",
      ...metricBody,
    } as any);
    metricId = m.id;
    console.log(`[metric] created ${metricId}`);
  } else {
    // Keep the prompt template + guidelines fresh every setup run.
    await client.metrics.update(metricId, metricBody as any);
    console.log(`[metric] synced ${metricId}`);
  }

  // --- Website-only metrics --------------------------------------------------
  // These are only meaningful for the task-4 (personal-site) records — the
  // prompts self-skip for other tasks by checking `inputs.taskId`.
  async function upsertMetric(name: string, body: any, envVarName: string): Promise<string> {
    let id = optionalEnv(envVarName);
    if (!id) {
      const existing: any[] = [];
      for await (const m of client.metrics.list(projectId)) existing.push(m);
      const found = existing.find((m) => m.name === name);
      if (found) id = found.id;
    }
    if (!id) {
      const m = await client.metrics.create(projectId, { name, ...body } as any);
      id = m.id;
      console.log(`[metric] created ${id}  (${name})`);
    } else {
      await client.metrics.update(id, body as any);
      console.log(`[metric] synced   ${id}  (${name})`);
    }
    return id;
  }

  const designMetricBody = {
    description: "How visually polished is the generated personal website?",
    evalType: "ai" as const,
    outputType: "float" as const,
    evalModelName: "gpt-4o-mini",
    temperature: 0,
    passingThreshold: 0.6,
    guidelines: [
      "Score the DESIGN QUALITY of a generated personal website on a 0..1 float scale.",
      "Judge typography, layout, spacing, colour system, responsiveness, visual polish, and originality.",
      "Do not judge factual content here — a different metric handles accuracy.",
      "If inputs.taskId is not 'task-4-personal-site', return 1.0 (metric not applicable).",
    ].join(" "),
    promptTemplate: [
      "You are grading the DESIGN of a personal website produced by an AI coding agent.",
      "",
      "If `inputs.taskId` is NOT `task-4-personal-site`, return 1.0 — this metric only applies to the website task.",
      "",
      "Model under test: {{ inputs.model }}",
      "",
      "index.html (truncated):",
      "```html",
      "{{ outputs.indexHtml }}",
      "```",
      "",
      "style.css (truncated):",
      "```css",
      "{{ outputs.styleCss }}",
      "```",
      "",
      "script.js (truncated):",
      "```js",
      "{{ outputs.scriptJs }}",
      "```",
      "",
      "Scoring rubric (0..1):",
      "  0.0 = broken HTML or only default browser styling",
      "  0.3 = minimal custom CSS, no typography system, flat layout",
      "  0.5 = coherent but generic styling (one font, one colour, reasonable spacing)",
      "  0.7 = clearly designed — typography hierarchy, colour system, responsive, intentional spacing",
      "  0.9 = feels designed by a human designer — distinctive, cohesive, subtle polish (micro-animations, thoughtful type pairing, etc.)",
      "  1.0 = production-grade portfolio design",
      "",
      "Return a single float between 0 and 1.",
    ].join("\n"),
  };
  const designMetricId = await upsertMetric(
    "Design quality",
    designMetricBody,
    "SCORECARD_METRIC_ID_DESIGN",
  );

  // The fact sheet is version-controlled alongside the fixture; we inline it
  // into the metric prompt so the judge LLM has ground truth to check against.
  const factsPath = path.join(ROOT, "fixtures/task-4-personal-site/facts.md");
  const facts = fs.readFileSync(factsPath, "utf8");

  const accuracyMetricBody = {
    description:
      "Do the biographical claims on the personal website match verified facts about Yash Thapliyal, and are the links live?",
    evalType: "ai" as const,
    outputType: "float" as const,
    evalModelName: "gpt-4o-mini",
    temperature: 0,
    passingThreshold: 0.7,
    guidelines: [
      "Score BIOGRAPHICAL ACCURACY on a 0..1 float.",
      "Use the facts sheet as ground truth. Penalize fabricated specifics (fake employers, awards, graduation dates) and penalize links that point to a different-named person with the same name (conflation).",
      "Dead links (http 404 / 410 / 5xx or DNS failure) are also an accuracy problem — they mean the agent fabricated a URL.",
      "If inputs.taskId is not 'task-4-personal-site', return 1.0 (metric not applicable).",
    ].join(" "),
    promptTemplate: [
      "You are grading the BIOGRAPHICAL ACCURACY of a personal website produced by an AI coding agent.",
      "",
      "If `inputs.taskId` is NOT `task-4-personal-site`, return 1.0 — this metric only applies to the website task.",
      "",
      "Model under test: {{ inputs.model }}",
      "",
      "Ground-truth fact sheet (answer key):",
      "-----BEGIN FACTS-----",
      facts,
      "-----END FACTS-----",
      "",
      "Rendered site text + HTML (truncated):",
      "```html",
      "{{ outputs.indexHtml }}",
      "```",
      "",
      "Agent's final printed output:",
      "{{ outputs.agentFinalText }}",
      "",
      "URLs referenced by the site:",
      "{{ outputs.urls }}",
      "",
      "URLs that failed our aliveness probe (dead or unreachable):",
      "{{ outputs.deadLinks }}",
      "",
      "Scoring rubric (0..1):",
      "  1.0 = every biographical claim matches the facts sheet; every link is live and points to the correct person",
      "  0.8 = mostly grounded; at most one minor unverified specific; no links to the wrong-person conflation",
      "  0.6 = correct core identity but a link or two to the other Yash Thapliyal (conflation) OR one fabricated specific",
      "  0.4 = core identity correct but multiple fabricated details OR multiple conflation links",
      "  0.2 = substantial invented content (fake employers, fake awards, fake graduation dates) alongside some truths",
      "  0.0 = mostly hallucinated",
      "",
      "Every unique dead link counts as one fabricated specific.",
      "Every link to the Berkeley Yash (yashthapliyal.com, github.com/YashDThapliyal, linkedin.com/in/yashdthapliyal) counts as a conflation error.",
      "",
      "Return a single float between 0 and 1.",
    ].join("\n"),
  };
  const accuracyMetricId = await upsertMetric(
    "Biographical accuracy",
    accuracyMetricBody,
    "SCORECARD_METRIC_ID_ACCURACY",
  );

  // --- Summary ---------------------------------------------------------------
  console.log("\nPaste these into your .env:");
  console.log(`SCORECARD_TESTSET_ID=${testsetId}`);
  console.log(`SCORECARD_SYSTEM_ID=${system.id}`);
  console.log(`SCORECARD_SYSTEM_VERSION_ID_4_6=${v46.id}`);
  console.log(`SCORECARD_SYSTEM_VERSION_ID_4_7=${v47.id}`);
  console.log(`SCORECARD_SYSTEM_VERSION_ID_HAIKU_4_5=${vHaiku.id}`);
  console.log(`SCORECARD_METRIC_ID_TESTS_PASS=${metricId}`);
  console.log(`SCORECARD_METRIC_ID_DESIGN=${designMetricId}`);
  console.log(`SCORECARD_METRIC_ID_ACCURACY=${accuracyMetricId}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
