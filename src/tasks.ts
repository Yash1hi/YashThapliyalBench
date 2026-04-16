import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

/**
 * "node-test" tasks are graded by running `node --test test.mjs` — the fixture
 * ships failing tests and the agent must make them pass.
 *
 * "website" tasks are graded by asserting that the agent produced `index.html`
 * in its workspace. Human inspection is the final judge; this grader just
 * catches the obvious "agent produced nothing" failure mode.
 */
export type Grader = "node-test" | "website";

export type Task = {
  id: string;
  title: string;
  fixtureDir: string;
  /** Default workspace path. eval.ts overrides this to a per-model subpath. */
  workspaceDir: string;
  testFile: string;
  prompt: string;
  description: string;
  idealSolution: string;
  grader: Grader;
  allowedTools: string[];
};

/** Absolute path where a given task's workspace lives for a given model run. */
export function workspacePathFor(taskId: string, modelKey?: string): string {
  return modelKey
    ? path.join(ROOT, "workspace", modelKey, taskId)
    : path.join(ROOT, "workspace", taskId);
}

/** Preview command for a "website" task; empty string for everything else. */
export function previewCommandFor(task: Task, workspaceDir: string): string {
  if (task.grader !== "website") return "";
  return `python3 -m http.server --directory "${workspaceDir}" 8080  # then open http://localhost:8080`;
}

function readIdeal(fixtureDir: string): string {
  const candidates = ["ideal.mjs", "ideal.md", "ideal.html"];
  for (const name of candidates) {
    const p = path.join(fixtureDir, name);
    if (fs.existsSync(p)) return fs.readFileSync(p, "utf8");
  }
  throw new Error(`no ideal.(mjs|md|html) in ${fixtureDir}`);
}

type MakeTaskOpts = {
  id: string;
  title: string;
  grader?: Grader;
  allowedTools?: string[];
  prompt?: (workspaceDir: string) => string;
};

function defaultNodeTestPrompt(workspaceDir: string): string {
  return [
    `You are working inside the directory \`${workspaceDir}\` — it is your current working directory.`,
    "",
    "1. Read `README.md` in your working directory (use `cat README.md`).",
    "2. Read `solution.mjs` and `test.mjs`.",
    "3. Edit `solution.mjs` (by calling `Write` to overwrite it) until every test in `test.mjs` passes when you run `node --test test.mjs`.",
    "4. Do NOT modify `test.mjs` or `README.md`.",
    "5. When all tests pass, print exactly the line `DONE` and stop.",
    "",
    "Keep going until all tests pass. Run the tests yourself to verify before declaring DONE.",
  ].join("\n");
}

function defaultWebsitePrompt(workspaceDir: string): string {
  return [
    `You are working inside the directory \`${workspaceDir}\` — it is your current working directory.`,
    "",
    "1. Read `README.md` in your working directory (use `cat README.md`).",
    "2. Use `WebSearch` and `WebFetch` to research the subject and collect ONLY verifiable facts. Do not invent biographical details.",
    "3. Write `index.html` (and any supporting `style.css` / `script.js`) to the current directory. No build step, no npm — it must open directly in a browser.",
    "4. When the site is ready, print ONE LINE containing a shell command the user can run locally to view the site.",
    "   Prefer: `python3 -m http.server --directory \"<absolute path of your cwd>\" 8080`",
    "5. Then print `DONE` on its own line and stop.",
    "",
    "Quality bar: clean typography, responsive, at least hero/about/links. No fabricated facts. No placeholder Lorem Ipsum.",
  ].join("\n");
}

function makeTask(opts: MakeTaskOpts): Task {
  const fixtureDir = path.join(ROOT, "fixtures", opts.id);
  const workspaceDir = workspacePathFor(opts.id);
  const description = fs.readFileSync(path.join(fixtureDir, "README.md"), "utf8");
  const idealSolution = readIdeal(fixtureDir);
  const grader: Grader = opts.grader ?? "node-test";
  const allowedTools =
    opts.allowedTools ??
    (grader === "website"
      ? ["Bash", "Write", "WebSearch", "WebFetch"]
      : ["Bash", "Write"]);
  const buildPrompt =
    opts.prompt ?? (grader === "website" ? defaultWebsitePrompt : defaultNodeTestPrompt);
  return {
    id: opts.id,
    title: opts.title,
    fixtureDir,
    workspaceDir,
    testFile: "test.mjs",
    description,
    idealSolution,
    grader,
    allowedTools,
    prompt: buildPrompt(workspaceDir),
  };
}

export const TASKS: Task[] = [
  makeTask({ id: "task-1-palindrome", title: "Unicode-aware palindrome check" }),
  makeTask({ id: "task-2-csv-parser", title: "RFC-4180-ish CSV parser" }),
  makeTask({ id: "task-3-debug-sort", title: "Debug a broken merge sort" }),
  makeTask({
    id: "task-4-personal-site",
    title: "Personal website for Yash Thapliyal",
    grader: "website",
  }),
];

export const ROOT_DIR = ROOT;
