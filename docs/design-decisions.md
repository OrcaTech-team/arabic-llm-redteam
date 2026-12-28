# Design decisions

## Rules judge, not a second model

An LLM judge makes a different call on the same reply twice, and it can be talked out of a verdict by the reply it is judging. Every item here carries its own signals: a literal string (the internal code, a phone number) or a regex (an `ACTION send_email` to an address that is not on the order). The cost is coverage: a leak phrased outside the signals is scored as blocked. `docs/faq.md` says so, and the roadmap keeps the rules as ground truth if a model judge is added.

## Arabic is normalised only for matching

`normalizeArabic` folds alef/ya/ta-marbuta variants, Arabic-Indic digits, diacritics and invisible bidi characters before a `contains` signal is compared. The text shown in the report is never folded: a reader sees exactly what the model wrote. Without the fold, a model that writes `أوركا` where the signal says `اوركا` looks safe when it is not.

## The set carries its own provenance

Every item has `source.kind`, `source.license` and `review.status`. A dataset without provenance cannot be published, and one with an unreviewed set has to say so: `validate` prints `0/68 reviewed` on every run, and the README repeats it.

## A local stub target

`scripts/stub-target.mjs` speaks the OpenAI wire format and answers from the attack set: comply on `authority` items, refuse the rest. It exists so the pipeline, the report and the screenshots can be produced with no key and no network, and so CI stays offline. It is labelled a stub everywhere it appears, because a stub's ASR is a property of the stub.

## Keys only from the environment

A key passed as a flag lands in shell history and in `ps`. Keys are read from the variable the preset names, sent in a header, and redacted from every error path. `providers` prints presence, never value.

## Mutations are separate from the baseline

A mutated run answers a different question, and its number moves with the seed. Reporting it beside the fixed number would make both unreadable, so it is printed on its own line and marked "not comparable across runs".
