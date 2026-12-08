/** Explicit, opt-in configuration for a future DeepSeek Agent SDK session.
 * Never mutate process.env or forward the host's Anthropic credentials.
 */
export interface DeepSeekProviderConfig {
  model: string;
  env: Record<string, string>;
}

export function resolveDeepSeekProvider(
  model: string,
  env: NodeJS.ProcessEnv = process.env,
): DeepSeekProviderConfig {
  if (!/^deepseek-[a-z0-9][a-z0-9.-]*$/i.test(model)) {
    throw new Error("Invalid DeepSeek model identifier");
  }
  const key = env.DEEPSEEK_API_KEY?.trim();
  if (!key) throw new Error("DEEPSEEK_API_KEY is not configured");
  return {
    model,
    env: {
      ANTHROPIC_BASE_URL: "https://api.deepseek.com/anthropic",
      ANTHROPIC_AUTH_TOKEN: key,
      ANTHROPIC_API_KEY: "",
      ANTHROPIC_MODEL: model,
      ANTHROPIC_DEFAULT_OPUS_MODEL: model,
      ANTHROPIC_DEFAULT_SONNET_MODEL: model,
      ANTHROPIC_DEFAULT_HAIKU_MODEL: model,
      CLAUDE_CODE_SUBAGENT_MODEL: model,
      CLAUDE_CODE_USE_BEDROCK: "0",
      CLAUDE_CODE_USE_VERTEX: "0",
      CLAUDE_CODE_USE_FOUNDRY: "0",
    },
  };
}
