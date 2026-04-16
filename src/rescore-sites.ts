import Scorecard, { runAndEvaluate, type SystemOptions } from "scorecard-ai";
import type { SystemVersion } from "scorecard-ai/resources/systems";
import { TASKS, workspacePathFor, previewCommandFor } from "./tasks.ts";
import { MODELS, requireEnv, systemVersionEnvKey, type ModelKey } from "./config.ts";
import { loadSiteBundle } from "./site-utils.ts";

/**
 * Rescore the already-built personal-site workspaces.
 *
 * This does NOT invoke the Claude Agent SDK — it reads the HTML/CSS/JS that
 * each model produced in previous runs, HEAD-probes every URL to check for
 * dead links, then creates a fresh Scorecard Run per model with all 3 metrics
 * (Tests pass, Design quality, Biographical accuracy) and a single record.
 *
 * Usage:
 *   npm run rescore                  # all models
 *   npm run rescore -- claude-opus-4-7   # specific model
 */

type AgentInput = {
  taskId: string;
  title: string;
  prompt: string;
  model: string;
};

async function rescoreOne(scorecard: Scorecard, modelKey: ModelKey, projectId: string, testsetId: string, metricIds: string[]) {
  const systemVersionId = requireEnv(systemVersionEnvKey(modelKey));
  const task = TASKS.find((t) => t.id === "task-4-personal-site");
  if (!task) throw new Error("task-4-personal-site not found");

  const workspaceDir = workspacePathFor(task.id, modelKey);
  console.log(`\n[${MODELS[modelKey].label}] loading ${workspaceDir}`);
  const bundle = await loadSiteBundle(workspaceDir);
  console.log(`  index.html: ${bundle.indexHtml.length} bytes, ${bundle.urls.length} urls`);
  if (bundle.deadLinks.length > 0) {
    console.log(`  DEAD LINKS (${bundle.deadLinks.length}):`);
    for (const u of bundle.deadLinks) console.log(`    ✗ ${u}`);
  } else {
    console.log(`  all ${bundle.liveLinks.length} links alive`);
  }

  // Pull the stored task-4 testcase so expected.description / idealSolution
  // flow into the record.
  let expected: Record<string, unknown> = {};
  let storedPrompt = "";
  for await (const tc of scorecard.testcases.list(testsetId)) {
    if ((tc.inputs as any).taskId === task.id) {
      expected = tc.expected;
      storedPrompt = (tc.inputs as any).prompt;
      break;
    }
  }

  const testcases = [
    {
      inputs: {
        taskId: task.id,
        title: task.title,
        prompt: storedPrompt,
        model: MODELS[modelKey].id,
      } satisfies AgentInput,
      expected,
    },
  ];

  const system = async (_input: AgentInput, _systemVersion: SystemVersion, _options?: SystemOptions) => {
    const indexExists = bundle.indexHtml.length > 0;
    return {
      testsPassed: indexExists,
      exitCode: indexExists ? 0 : 1,
      turns: 0,
      durationMs: 0,
      model: MODELS[modelKey].id,
      workspaceDir,
      previewCommand: previewCommandFor(task, workspaceDir),
      agentFinalText: "(rescored from existing workspace — agent not re-invoked)",
      testsOutputTail: indexExists ? `index.html present (${bundle.indexHtml.length} bytes embedded)` : "missing index.html",
      // Website-specific payload the Design + Accuracy metrics read.
      indexHtml: bundle.indexHtml,
      styleCss: bundle.styleCss,
      scriptJs: bundle.scriptJs,
      urls: bundle.urls,
      liveLinks: bundle.liveLinks,
      deadLinks: bundle.deadLinks,
      linkReport: bundle.linkReport,
      otherFiles: bundle.otherFiles,
    };
  };

  const run = await runAndEvaluate(scorecard, {
    projectId,
    testcases,
    metricIds,
    systemVersionId,
    system,
  });
  console.log(`  run ${run.id} → ${run.url}`);
  return { modelKey, run };
}

async function main() {
  const apiKey = requireEnv("SCORECARD_API_KEY");
  const projectId = requireEnv("SCORECARD_PROJECT_ID");
  const testsetId = requireEnv("SCORECARD_TESTSET_ID");
  const metricIds = [
    requireEnv("SCORECARD_METRIC_ID_TESTS_PASS"),
    requireEnv("SCORECARD_METRIC_ID_DESIGN"),
    requireEnv("SCORECARD_METRIC_ID_ACCURACY"),
  ];

  const scorecard = new Scorecard({ apiKey });

  const arg = process.argv[2];
  const modelKeys: ModelKey[] = arg
    ? [arg as ModelKey]
    : ["claude-opus-4-7", "claude-opus-4-6", "claude-haiku-4-5"];

  const results: Array<{ modelKey: ModelKey; run: { id: string; url: string } }> = [];
  for (const mk of modelKeys) {
    results.push(await rescoreOne(scorecard, mk, projectId, testsetId, metricIds));
  }

  console.log(`\n=========== RESCORE SUMMARY ===========`);
  for (const { modelKey, run } of results) {
    console.log(`  ${MODELS[modelKey].label.padEnd(12)} ${run.url}`);
  }
  console.log(`=======================================\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
