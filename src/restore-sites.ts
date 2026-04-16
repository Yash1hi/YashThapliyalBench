import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Scorecard from "scorecard-ai";
import { requireEnv } from "./config.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

/**
 * Reconstruct a personal-site workspace from Scorecard records.
 *
 * Pass a list of `runId:modelLabel` pairs on the command line; for each one
 * this pulls the run's records, finds the task-4-personal-site record,
 * extracts `outputs.metadata.sdk_outputs.{indexHtml,styleCss,scriptJs}`, and
 * writes them to `restored/<modelLabel>/task-4-personal-site/`.
 *
 * Usage:
 *   npm run restore -- 183893:opus-4-7 183901:opus-4-6 183922:haiku-4-5
 */
async function main() {
  const apiKey = requireEnv("SCORECARD_API_KEY");
  const client = new Scorecard({ apiKey });

  const pairs = process.argv.slice(2);
  if (pairs.length === 0) {
    console.error("usage: restore <runId:label> [<runId:label> ...]");
    process.exit(1);
  }

  const outRoot = path.join(ROOT, "restored");
  await fs.promises.mkdir(outRoot, { recursive: true });

  for (const pair of pairs) {
    const [runId, label] = pair.split(":");
    if (!runId || !label) {
      console.error(`bad pair: ${pair}`);
      continue;
    }
    console.log(`\n[run ${runId} -> ${label}]`);

    let found: any = null;
    for await (const rec of client.records.list(runId)) {
      const meta = (rec as any)?.outputs?.metadata ?? {};
      if (meta.task_id === "task-4-personal-site") {
        found = rec;
        break;
      }
    }
    if (!found) {
      console.warn(`  no task-4 record in run ${runId}`);
      continue;
    }

    const sdkOutputs = (found as any).outputs.metadata.sdk_outputs ?? {};
    const indexHtml = sdkOutputs.indexHtml ?? "";
    const styleCss = sdkOutputs.styleCss ?? "";
    const scriptJs = sdkOutputs.scriptJs ?? "";

    const destDir = path.join(outRoot, label, "task-4-personal-site");
    await fs.promises.mkdir(destDir, { recursive: true });
    await fs.promises.writeFile(path.join(destDir, "index.html"), indexHtml);
    if (styleCss) await fs.promises.writeFile(path.join(destDir, "style.css"), styleCss);
    if (scriptJs) await fs.promises.writeFile(path.join(destDir, "script.js"), scriptJs);

    console.log(`  wrote ${destDir}`);
    console.log(`    index.html: ${indexHtml.length} bytes`);
    if (styleCss) console.log(`    style.css:  ${styleCss.length} bytes`);
    if (scriptJs) console.log(`    script.js:  ${scriptJs.length} bytes`);
    console.log(`    preview: python3 -m http.server --directory "${destDir}" <port>`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
