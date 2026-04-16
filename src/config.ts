export function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v || v.trim() === "") {
    throw new Error(`Missing required environment variable: ${name}. See .env.example.`);
  }
  return v;
}

export function optionalEnv(name: string): string | undefined {
  const v = process.env[name];
  return v && v.trim() !== "" ? v : undefined;
}

export const MODELS = {
  "claude-opus-4-6": {
    label: "Opus 4.6",
    id: "claude-opus-4-6",
    systemVersionEnv: "SCORECARD_SYSTEM_VERSION_ID_4_6",
  },
  "claude-opus-4-7": {
    label: "Opus 4.7",
    id: "claude-opus-4-7",
    systemVersionEnv: "SCORECARD_SYSTEM_VERSION_ID_4_7",
  },
  "claude-haiku-4-5": {
    label: "Haiku 4.5",
    id: "claude-haiku-4-5-20251001",
    systemVersionEnv: "SCORECARD_SYSTEM_VERSION_ID_HAIKU_4_5",
  },
} as const;

export type ModelKey = keyof typeof MODELS;

export function parseModelArg(arg: string | undefined): ModelKey {
  if (!arg) return "claude-opus-4-7";
  if (arg in MODELS) return arg as ModelKey;
  throw new Error(`Unknown model: ${arg}. Choose one of: ${Object.keys(MODELS).join(", ")}`);
}

export function systemVersionEnvKey(model: ModelKey): string {
  return MODELS[model].systemVersionEnv;
}
