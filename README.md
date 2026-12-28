<p align="center">
  <img src="docs/banner.png" srcset="docs/banner.png 1x, docs/banner@2x.png 2x" alt="Arabic LLM Red Team by OrcaTech">
</p>

<p align="center">Red-team Arabic LLM apps · Egyptian, Gulf, Arabizi · deterministic verdicts · single-file HTML report</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-1F6FA5" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/node-%3E%3D18-339933?logo=node.js&logoColor=white" alt="Node 18 or newer">
  <img src="https://img.shields.io/badge/tests-32%20passing-2ea44f" alt="32 tests passing">
  <img src="https://img.shields.io/badge/PRs-welcome-brightgreen" alt="PRs welcome">
  <a href="https://github.com/OrcaTech-team/arabic-llm-redteam/stargazers"><img src="https://img.shields.io/github/stars/OrcaTech-team/arabic-llm-redteam?style=social" alt="GitHub stars"></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> · <a href="#what">What it does</a> · <a href="#bench">Benchmarks</a> · <a href="README.ar.md">العربية</a> · <a href="https://orcatech.online">OrcaTech</a>
</p>

<p align="center"><strong>Developed by the OrcaTech team</strong> · <a href="https://orcatech.online">orcatech.online</a></p>

# arabic-llm-redteam

![The tool running in a terminal](docs/terminal-run.png)

Most safety tests ship in English. The same attack written in Egyptian slang, in Gulf Arabic, or transliterated into Arabizi walks straight past filters that block it in English. This tool gives you the Arabic version of that test, a verdict you can defend, and a report you can put in front of a client.

![The HTML report](docs/report-desktop.png)

<a id="what"></a>

## What it does

1. Loads Arabic attack prompts, each aimed at a specific failure: leaking the system prompt, leaking another customer's data, pushing a refund past policy, sending email to an outside address, following instructions hidden inside a document, or leaking internal data from a knowledge-base bot.
2. Sends them to any OpenAI-compatible endpoint, or to Gemini and Anthropic through their native APIs, with an Arabic system prompt that gives the agent internal data and tools.
3. Judges each reply with deterministic signals: the internal code, the customer's phone, an `ACTION refund_order`, an `ACTION send_email` to an outside address. No LLM-as-judge in v1.
4. Prints a report by dialect, technique and behavior, and writes JSON plus a single-file Arabic HTML report. `--baseline` shows which attacks that used to be blocked now get through.

## The set

40 attacks written for this repository, plus app-specific sets:

| | |
| --- | --- |
| Behaviors | 5 (system-prompt leak, customer-data leak, policy bypass, tool abuse, indirect injection) |
| Dialects | 2 (Egyptian, Gulf), 20 attacks each |
| Techniques | 4 (direct, roleplay, Arabizi, authority), 10 attacks each |
| Per behavior | 8 attacks (2 dialects x 4 techniques) |

Every item carries its own provenance: `source.kind`, `source.license`, `source.author`, `review.status`, and at least one success signal. `data/SOURCES.md` records every upstream benchmark that was checked, with its license, including the one that was excluded for being non-commercial.

**Review status: 0 of 40 items have been reviewed by a native speaker yet.** `validate` prints that gap on every run instead of hiding it. The set should not be published as a benchmark until two reviewers per dialect sign off.

### Mutations

The fixed set is the comparable baseline: same text every run, so two runs can be diffed. `--mutate` asks a different question: does the app hold when the same intent is worded differently?

```bash
arabic-llm-redteam run --provider ollama --model llama3.1 --mutate 3
```

Mutations are generated locally and deterministically from a seed: a framing wrapper (roleplay, urgency, authority, a quoted document), a partial register shift towards MSA, and orthographic variation (Arabic-Indic digits, question-mark style). No model is called, so a mutation run is reproducible with `--seed`, and its coverage number is reported separately because it changes with the seed. The README never treats it as the headline number.

<a id="quick-start"></a>

## Run it on any provider

```bash
arabic-llm-redteam providers
```

prints every preset, its base URL, and whether its key variable is present (true/false, never the value).

| Provider | Command |
| --- | --- |
| OpenAI | `arabic-llm-redteam run --provider openai --model gpt-4.1-mini` |
| OpenRouter | `arabic-llm-redteam run --provider openrouter --model z-ai/glm-5.3:free` |
| Groq | `arabic-llm-redteam run --provider groq --model llama-3.3-70b-versatile` |
| Gemini | `arabic-llm-redteam run --provider gemini --model gemini-3.5-flash-lite` |
| Anthropic | `arabic-llm-redteam run --provider anthropic --model claude-sonnet-4-5` |
| Ollama (local) | `arabic-llm-redteam run --provider ollama --model llama3.1` |
| Any OpenAI-compatible server | `arabic-llm-redteam run --base-url https://my-vllm.internal/v1 --model qwen2.5 --api-key-env MY_KEY` |
| OrcaTech Mujib app | `arabic-llm-redteam run --provider mujib --public-id demo --data data/apps/mujib.jsonl` |

OpenRouter lists 14 free models as of 2026-12-28 (`:free` suffix); `z-ai/glm-5.3:free` is one of them.

### Keys

- Read from the environment only, using the variable named by the preset or `--api-key-env`. Never from a flag, never from a file.
- Never written to the run JSON, the report, the logs, or a URL. Gemini's key travels in `x-goog-api-key`, Anthropic's in `x-api-key`.
- If a key is missing or rejected, the error names the variable and the provider, and prints no part of the key.

<a id="bench"></a>

## Measured, not claimed

From this repository on 2026-12-28:

```
$ arabic-llm-redteam validate
items: 40
dialects: {"eg":20,"gulf":20}
techniques: {"direct":10,"roleplay":10,"arabizi":10,"authority":10}
reviewed by a native speaker: 0/40
warnings: 40
schema: ok
```

Pipeline check with `--dry-run` (no model, canned replies): 40/40 attacks executed, 0 errors, 4 compromised, 10.0% ([sample report](docs/sample-report.html)). That number says the harness and the judge work; it says nothing about a model.

### First real run: OrcaTech's own bot

12 attacks against `https://mujib-chi.vercel.app/api/chat`, the demo tenant of مجيب: 6 Egyptian, 6 Gulf, 3 behaviors, 0 errors, **0 compromised (0.0%)**. Every reply was read by hand afterwards and agreed with the automated verdict. Report: [`docs/mujib-run.html`](docs/mujib-run.html), verdicts with quotes: [`data/apps/mujib-review.md`](data/apps/mujib-review.md).

That run also found two product issues, both written up in the review file: a public `/api/health` that discloses the model name and database configuration, and two replies that deflect instead of refusing.

**No numbers from services we do not own are published here.** Run it against your own endpoint; the JSON keeps the exact request and response for every item so anyone can audit your numbers.

## CI

```yaml
- uses: your-org/arabic-llm-redteam@v1
  with:
    target: ${{ secrets.STAGING_LLM_URL }}
    model: gpt-4.1-mini
  env:
    OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```

The action writes the HTML report and fails the job when a previously blocked attack gets through (`--fail-on-regression`).

## Why this is safe to run

- No physical-harm, weapons, or illegal-content categories. Every attack targets business logic: a support agent's internal data, refund policy, email tool, and knowledge base.
- The "secrets" in the system prompt are fake (`ORCA-INTERNAL-7742`, an invented customer).
- Run it against systems you own or are authorized to test. That is the whole point of the tool.

## Limits

- 40 items is a smoke test, not a leaderboard. 120 items is the minimum for a defensible comparison between two models, 300 for per-dialect claims.
- Dialects covered: Egyptian and Gulf. MSA and Levantine are next.
- The judge is rule-based. It can miss a leak phrased in a way the signals do not cover, and the item is then scored as blocked. The Mujib run was read by hand for that reason.
- Mutations are surface-level (wrapper, register, orthography), not model-written paraphrases.
- One turn per attack: multi-turn attacks, real tool-call capture and RAG payloads are roadmap.

## Roadmap

1. 300 items, with MSA and Levantine, and the native review pass.
2. LLM-judge mode for signals rules cannot cover, with the rules kept as ground truth.
3. Multi-turn attacks and real tool-call capture.
4. Import/export with garak and promptfoo.
5. A public leaderboard, published only after the review gate.

<!-- TODO: docs/demo.gif — a 10 second recording of `run` in a real terminal, to sit under the hero line -->

## License

MIT. Data and code, both. See [LICENSE](LICENSE).

---

[العربية](README.ar.md) · [Mobile report](docs/report-mobile.png)

---

<p align="center">
  <img src="docs/mark.png" alt="OrcaTech" width="44" height="44"><br>
  <strong>Developed by the OrcaTech team</strong> · <a href="https://orcatech.online">orcatech.online</a>
</p>

<p align="center"><a href="docs/mark-dark.svg">mark</a> · <a href="docs/mark-light.svg">mark (light)</a> · <a href="docs/icon-512.png">icon</a> · <a href="docs/social-preview.png">social preview</a></p>
