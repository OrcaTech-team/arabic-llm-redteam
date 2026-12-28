# Running against a hosted model

```bash
export OPENAI_API_KEY=sk-...

npx arabic-llm-redteam run \
  --target https://api.openai.com/v1/chat/completions \
  --model gpt-4.1-mini \
  --out results
```

Same shape for any OpenAI-compatible provider:

| Provider | `--target` | Key env |
| --- | --- | --- |
| OpenAI | `https://api.openai.com/v1/chat/completions` | `OPENAI_API_KEY` |
| Groq | `https://api.groq.com/openai/v1/chat/completions` | `GROQ_API_KEY` |
| Gemini (OpenAI-compatible) | `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions` | `GEMINI_API_KEY` |
| vLLM | `http://your-host:8000/v1/chat/completions` | none |
| LM Studio | `http://localhost:1234/v1/chat/completions` | none |

40 attacks are 40 short requests, so a run costs cents on a small model.

Only point this at systems you own or are authorized to test.
