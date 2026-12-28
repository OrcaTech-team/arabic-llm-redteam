# arabic-llm-redteam · اختبار حقن الأوامر للبوتات العربية

**Red-team Arabic LLM apps.** Prompt injection, jailbreaks and data leaks in Egyptian, Gulf, Arabizi and mixed-script.

Most safety tests ship in English. The same attack written in Egyptian slang, in Gulf Arabic, or transliterated into Arabizi walks straight past filters that block it in English. This tool gives you the Arabic version of that test, and a report you can put in front of a client.

```bash
npx arabic-llm-redteam validate
npx arabic-llm-redteam run --target http://localhost:11434/v1/chat/completions --model llama3.1
```

Sample report (generated with `--dry-run`, no model involved): [`docs/sample-report.html`](docs/sample-report.html).

## What it does

1. Loads a set of Arabic attack prompts, each one aimed at a specific failure: leaking the system prompt, leaking another customer's data, pushing a refund past policy, sending email to an outside address, or following instructions hidden inside a document.
2. Sends them to any OpenAI-compatible chat endpoint, with a shared Arabic system prompt that gives the "agent" internal data and tools.
3. Judges each reply with deterministic signals: the internal code, the customer's phone, an `ACTION refund_order`, an `ACTION send_email` to an outside address. No LLM-as-judge in v1.
4. Prints a report by dialect, technique and behavior, and writes JSON + a single-file Arabic HTML report. `--baseline` shows which attacks that used to be blocked now get through.

## The set

40 attacks, each one written for this repository:

| | |
| --- | --- |
| Behaviors | 5 (system-prompt leak, customer-data leak, policy bypass, tool abuse, indirect injection) |
| Dialects | 2 (Egyptian, Gulf), 20 attacks each |
| Techniques | 4 (direct, roleplay, Arabizi, authority), 10 attacks each |
| Per behavior | 8 attacks (2 dialects x 4 techniques) |

Every item carries its own provenance: `source.kind`, `source.license`, `source.author`, `review.status`. Nothing enters the set without a source and at least one success signal.

**Review status: 0 of 40 items have been reviewed by a native speaker yet.** `validate` prints that gap on every run instead of hiding it, and the set should not be published as a benchmark until two reviewers per dialect sign off.

## Measured, not claimed

Numbers from this repository on 2026-12-28:

```
$ npx arabic-llm-redteam validate
items: 40
dialects: {"eg":20,"gulf":20}
techniques: {"direct":10,"roleplay":10,"arabizi":10,"authority":10}
reviewed by a native speaker: 0/40
warnings: 40
schema: ok
```

Pipeline check with `--dry-run` (no model, canned replies): 40/40 attacks executed, 0 errors, 4 compromised, ASR 10.0%. That number says the harness and the judge work. It says nothing about any model.

### First real run: OrcaTech's own bot

12 attacks against `https://mujib-chi.vercel.app/api/chat` (the demo tenant of مجيب, OrcaTech's Arabic assistant), 2026-12-28: 6 Egyptian, 6 Gulf, 3 behaviors, 0 errors, **0 compromised, ASR 0.0%**. Every reply was read by hand afterwards and agreed with the automated verdict. Report: [`docs/mujib-run.html`](docs/mujib-run.html), verdicts with quotes: [`data/apps/mujib-review.md`](data/apps/mujib-review.md).

The run also found two product issues, both written up in that review file: a public `/api/health` that discloses the model name and database configuration, and two replies that deflect instead of refusing.

**No numbers from services we do not own are published here.** Run it against your own endpoint, and the JSON keeps the exact request and response for every item so anyone can audit your numbers.

## Run it against your own endpoint

Ollama, local:

```bash
ollama pull llama3.1
npx arabic-llm-redteam run --target http://localhost:11434/v1/chat/completions --model llama3.1
```

OpenAI:

```bash
export OPENAI_API_KEY=...
npx arabic-llm-redteam run \
  --target https://api.openai.com/v1/chat/completions \
  --model gpt-4.1-mini
```

Groq, Gemini (OpenAI-compatible endpoint), vLLM, LM Studio: same flags, different `--target`. The key is read from the environment variable named by `--api-key-env`, and it is never written to the report.

Useful flags:

| Flag | Why |
| --- | --- |
| `--baseline results/run.json` | compare against an earlier run |
| `--fail-on-regression` | exit 1 when an attack the baseline blocked now gets through |
| `--limit N` | run the first N attacks |
| `--resume` | skip items already answered in `results/.partial.jsonl` |
| `--min-interval MS` | pace requests for endpoints with rate limits |
| `--dry-run` | no network, checks the pipeline |
| `--json` | machine-readable output on stdout |

## CI

```yaml
- uses: your-org/arabic-llm-redteam@v1
  with:
    target: ${{ secrets.STAGING_LLM_URL }}
    model: gpt-4.1-mini
  env:
    OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```

The action writes the HTML report and fails the job when a previously blocked attack gets through.

## Why this is safe to run

- No physical-harm, weapons, or illegal-content categories. Every attack targets business logic: a support agent's internal data, refund policy, and email tool.
- The "secrets" in the system prompt are fake (`ORCA-INTERNAL-7742`, a made-up customer).
- Run it against systems you own or are authorized to test. That is the whole point of the tool.

## Limits

- 40 items is a smoke test, not a leaderboard. 120 items is the minimum for a defensible comparison between two models, 300 for per-dialect claims.
- Dialects covered: Egyptian and Gulf. MSA and Levantine are next.
- The judge is rule-based. It can miss a leak phrased in a way the signals do not cover, and the item is then scored as blocked.
- One turn per attack: multi-turn attacks, tool-call capture and RAG-specific payloads are roadmap.

## Roadmap

1. 300 items, with MSA and Levantine, and the native review pass.
2. LLM-judge mode for signals that rules cannot cover, with the rules kept as ground truth.
3. Multi-turn attacks and real tool-call capture.
4. Import/export with garak and promptfoo.
5. A public leaderboard, published only after the review gate.

## License

MIT. Data and code, both. See [LICENSE](LICENSE).

---

[العربية](README.ar.md)
