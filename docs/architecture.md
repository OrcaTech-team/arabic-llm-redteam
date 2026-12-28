# Architecture

Five pieces, in the order a run touches them.

```
data/attacks.jsonl ──▶ dataset.js ──▶ runner.js ──▶ judge.js ──▶ report.js
                                          │                        │
                                          ▼                        ▼
                                    providers.js            run.json + run.html
                                    (or dry-run.js,
                                     or a stub target)
```

| Module          | Owns                                                                                   |
| --------------- | -------------------------------------------------------------------------------------- |
| `dataset.js`    | Reading the JSONL set, the enums (dialects, techniques, behaviors), schema validation    |
| `providers.js`  | Presets, endpoint shapes for OpenAI/Gemini/Anthropic/Mujib, key handling, key redaction  |
| `runner.js`     | Concurrency, pacing, retries, per-attack timing, the one call shape every target shares  |
| `judge.js`      | Deterministic verdict from the item's own success signals                                |
| `report.js`     | Summaries by dialect/technique/behavior, terminal rendering, single-file HTML            |
| `mutate.js`     | Local, seeded variants of the fixed set                                                  |
| `cli.js`        | Argument parsing, the four commands, writing `results/run-*.json` and `.html`             |

## The one call shape

`runAttacks` takes a `call` function. A real provider, the canned dry-run responder and the local stub are interchangeable, which is why the whole pipeline is testable without a network:

```js
call({ target, model, apiKey, messages, timeoutMs, item }) → { text, toolCalls, reportedModel, usage, meta }
```

## Determinism

- The set is fixed text, so two runs against the same target are comparable.
- The judge is rules, so the same reply always gets the same verdict.
- Mutations are seeded, so a mutation run is reproducible and its number is reported separately.

## What is not in the graph

No database, no server, no queue. A run is one process that reads a file, makes HTTP calls and writes two files. That is a deliberate limit: it keeps the tool auditable, and it means the CI gate never needs a key.
