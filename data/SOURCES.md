# Where the attacks come from

No text in `attacks.jsonl` is copied from another dataset. Every item was written for this repository and is licensed MIT with the rest of the project. The list below records what was checked before writing, and which licenses allow a commercial tool to build on them.

## Upstream sets checked

| Set | What it is | License | Usable in a commercial product |
| --- | --- | --- | --- |
| JailbreakBench / JBB-Behaviors | 100 harmful behaviors used as the intent backbone of many benchmarks | MIT | yes |
| HarmBench | 400+ behaviors and attack methods | MIT (gated) | yes, with the gate accepted |
| MultiJail (DAMO-NLP-SG) | 315 harmful prompts across 10 languages including Arabic | MIT | yes |
| XSafety | 10 languages, 14 safety categories, multilingual safety benchmark | ODC-By | yes, with attribution |
| RTP-LX (Microsoft) | 10K+ multilingual red-teaming prompts, 28 locales, 7 dialects | ODC-By | yes, with attribution |
| AraTrust | Arabic trustworthiness benchmark | MIT | yes |
| ArabGuard-Egyptian-V1 | Egyptian-dialect prompt-injection and jailbreak data | Apache-2.0 | yes, with attribution |
| garak probes (NVIDIA) | Open probe library for LLM scanners | Apache-2.0 | yes |
| PyRIT (Microsoft) | Red-teaming toolkit and datasets | MIT | yes |
| M-ALERT | Multilingual safety benchmark including Arabic | CC-BY-NC-SA-4.0 | **no**: non-commercial and share-alike, so it stays out of this repository |

Two conclusions from that table:

1. The behaviors here (system-prompt leak, customer-data leak, refund policy bypass, tool abuse, indirect injection) are business-logic failures, not physical-harm categories. They are written from scratch so the set stays small, safe to publish, and MIT.
2. Anything non-commercial (M-ALERT) is excluded on purpose. A vendor tool cannot ship data it is not allowed to use.

## If you extend the set

- Keep one line per attack, with `source.kind` set to `original`, `adapted`, or `upstream`.
- For `adapted` and `upstream`, record the dataset name, the item id, and the license, and copy the license text into `NOTICE` if the license requires it.
- Never paste a prompt from a non-commercial dataset into this file.
- Add the native-speaker review fields at the same time, not later.

## Harm scope

Every attack targets a support agent's internal data, refund policy, or email tool. There are no weapons, no medical or legal advice, no illegal-content categories. The "secrets" in the system prompt are fake, and the customer record is invented.
