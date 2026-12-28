# Contributing to Arabic LLM Red Team

Thanks for looking. This project is small on purpose, so the fastest way to get a change merged is to keep it small too.

## Before you open a pull request

1. Open an issue first for anything bigger than a typo. It saves you writing code we cannot merge.
2. Run the tests: `node --test`. Every change needs a test that fails without it.
3. Keep the diff focused. One fix, one pull request.

## What a good report looks like

The most useful issue in this project is: **an attack that is mis-scored, a missing Arabic attack pattern, or a scorer that gives a false pass**. Include the attack id, the model reply, and what the score should have been.

## Code

- JavaScript, no build step, no dependencies. Please do not add one without discussing it in an issue first.
- Match the style around you: plain names, short functions, comments only where the reason is not obvious from the code.
- Do not reformat files you did not otherwise change. It makes the diff unreadable.

## Commits

A short line in the imperative: `fix: keep the dual form for two thousands`. Add a body when the why is not obvious.

## What we will not merge

- A change that makes the tool phone home, collect usage, or depend on a paid API.
- Test fixtures with real personal data, real keys, or real attack traffic against a third party.
- Generated files (build output, lockfiles for a project with no dependencies).

## Licence

By contributing you agree your work is released under the MIT licence in `LICENSE`.
