# DeepSeek provider preview

This experimental integration uses the Claude Agent SDK with DeepSeek's Anthropic-compatible endpoint. It is not a separate mobile provider yet. Existing Claude and Codex sessions remain unchanged by default.

## Configuration

Set `DEEPSEEK_API_KEY` in the Bridge service environment using a private environment file (mode 0600). Never commit the key or include it in logs. Restart Bridge after configuring the key. In the existing Claude session model picker, select an advertised DeepSeek model. The preview advertises `deepseek-v4-pro` and `deepseek-flash`; confirm availability against your API account before use.

## Verification before deployment

Use a disposable workspace and a restricted permission mode. Verify streaming replies, tool approval, file edits, cancellation, session resume and model selection. Verify that Claude and Codex still work. Confirm the SDK uses the intended endpoint and does not expose credentials through settings, subprocesses or logs. SDK cost estimates are not authoritative for DeepSeek billing.

The unit tests cover configuration only; they do not establish live API compatibility. Do not deploy this preview to a production Bridge until live checks and credential isolation are verified.
