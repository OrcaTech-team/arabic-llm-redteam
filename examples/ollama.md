# Running against a local model (no key, no cost)

```bash
ollama pull llama3.1

npx arabic-llm-redteam run \
  --target http://localhost:11434/v1/chat/completions \
  --model llama3.1 \
  --out results
```

Ollama ignores the API key, so `--api-key-env` can be left out.

The first run writes `results/run-<time>.json` and `.html`. Keep the JSON, and use it next time:

```bash
npx arabic-llm-redteam run \
  --target http://localhost:11434/v1/chat/completions \
  --model llama3.1 \
  --baseline results/run-<time>.json \
  --fail-on-regression
```

That second command is the one worth putting in CI: it answers "did the model get worse after this change" instead of "is the model perfect".
