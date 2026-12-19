import type { NextConfig } from "next";

const config: NextConfig = {
  outputFileTracingIncludes: { "/demo/**": ["./design-systems/*.md"] },
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;
