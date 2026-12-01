export function assertDemoSeedAllowed(env: NodeJS.ProcessEnv = process.env): void {
  if (env.NODE_ENV === "production" && env.ALLOW_DEMO_SEED !== "true") {
    throw new Error(
      "Refusing to run demo seed in production. Set ALLOW_DEMO_SEED=true explicitly if intended."
    );
  }
}

export function resolveSeedAdminPassword(env: NodeJS.ProcessEnv = process.env): string {
  const configured = env.SEED_ADMIN_PASSWORD?.trim();
  if (configured) {
    if (configured.length < 8) {
      throw new Error("SEED_ADMIN_PASSWORD must be at least 8 characters.");
    }
    return configured;
  }

  if (env.NODE_ENV === "production") {
    throw new Error(
      "SEED_ADMIN_PASSWORD environment variable is required when seeding in production."
    );
  }

  return "AdminMindCare#2026";
}
