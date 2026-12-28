# Changelog

All notable changes to this project. Dates are ISO. This project follows semantic versioning once it reaches 1.0.

## [Unreleased]

- Nothing yet.

## [Arabic LLM Red Team 0.1.0] - 2026-12-28

First public release. What it does: runs 40 fixed jailbreak and prompt-injection attacks against Arabic-speaking model guardrails and scores the results.

- df22b7e Drop the duplicate description and stack lines from the README header
- 1678382 README header: description line, badges and quick links
- 51da68d Use the project banner at the top of the README
- 20077c1 Add the OrcaTech mark to the READMEs, the report header and the package metadata
- 437c8bd Providers (openai/gemini/anthropic/ollama/mujib), --mutate, redesigned report, README images
- 3318faf Tests: cover the app-specific Mujib set, keep the 40-item set assertions exact
- 20a5605 Mujib run: 12 attacks, 0 compromised, manual review + two product findings
- 761bb81 arabic-llm-redteam 0.1.0: 40 Arabic attacks, deterministic judge, HTML report
