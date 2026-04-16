import fs from "node:fs/promises";
import path from "node:path";
import { TASKS, ROOT_DIR, type Task } from "./tasks.ts";

async function copyFixture(fixtureDir: string, destDir: string) {
  await fs.rm(destDir, { recursive: true, force: true });
  await fs.mkdir(destDir, { recursive: true });
  // Exclude `ideal.*` — the reference solution we ship to Scorecard as
  // testcase.expected. It must never land in the agent's workspace or the
  // agent could just cat it and win.
  await fs.cp(fixtureDir, destDir, {
    recursive: true,
    filter: (src) => !/^ideal\.(mjs|md|html)$/.test(path.basename(src)),
  });
}

/** Reset a single task's workspace. If `destDir` is omitted, uses task.workspaceDir. */
export async function resetTask(task: Task, destDir?: string) {
  await copyFixture(task.fixtureDir, destDir ?? task.workspaceDir);
}

export async function resetAll() {
  const workspaceRoot = path.join(ROOT_DIR, "workspace");
  await fs.mkdir(workspaceRoot, { recursive: true });
  for (const t of TASKS) {
    await copyFixture(t.fixtureDir, t.workspaceDir);
    console.log(`  reset ${t.id}`);
  }
}

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const which = process.argv[2];
  if (which) {
    const t = TASKS.find((x) => x.id === which);
    if (!t) {
      console.error(`unknown task: ${which}`);
      process.exit(1);
    }
    await resetTask(t);
    console.log(`reset ${which}`);
  } else {
    console.log("resetting all task workspaces...");
    await resetAll();
    console.log("done.");
  }
}
