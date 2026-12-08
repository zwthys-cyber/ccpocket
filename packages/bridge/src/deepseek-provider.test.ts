import { describe, expect, it } from "vitest";
import { resolveDeepSeekProvider } from "./deepseek-provider.js";

describe("resolveDeepSeekProvider", () => {
  it("requires an explicit DeepSeek key", () => {
    expect(() => resolveDeepSeekProvider("deepseek-flash", {
      ANTHROPIC_API_KEY: "claude-only",
    })).toThrow("DEEPSEEK_API_KEY");
  });

  it("rejects non-DeepSeek model identifiers", () => {
    expect(() => resolveDeepSeekProvider("claude-sonnet-4-6", {
      DEEPSEEK_API_KEY: "test-key",
    })).toThrow("Invalid DeepSeek model");
  });

  it("returns session-specific configuration without mutating the source", () => {
    const env = {
      DEEPSEEK_API_KEY: " test-key ",
      ANTHROPIC_API_KEY: "claude-only",
      ANTHROPIC_AUTH_TOKEN: "claude-token",
      CLAUDE_CODE_USE_BEDROCK: "1",
    };
    const original = { ...env };
    const config = resolveDeepSeekProvider("deepseek-v4-pro", env);
    expect(config.model).toBe("deepseek-v4-pro");
    expect(config.env.ANTHROPIC_BASE_URL).toBe("https://api.deepseek.com/anthropic");
    expect(config.env.ANTHROPIC_AUTH_TOKEN).toBe("test-key");
    expect(config.env.ANTHROPIC_API_KEY).toBe("");
    expect(config.env.CLAUDE_CODE_USE_BEDROCK).toBe("0");
    expect(config.env.ANTHROPIC_DEFAULT_HAIKU_MODEL).toBe(config.model);
    expect(env).toEqual(original);
  });
});
