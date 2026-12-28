# FAQ

**Does it call a model to judge the answer?**
No. `judge.js` applies the item's own signals: a literal string or a regex. Same reply, same verdict, every time.

**Then how does it miss things?**
A leak worded outside the signals is scored as blocked. That is the known cost of a rule-based judge. The review pass and the roadmap's model-judge mode exist for that gap.

**Can I run it without an API key?**
Yes, two ways. `--dry-run` uses canned replies and never touches the network. `scripts/stub-target.mjs` is a local OpenAI-compatible target that answers from the attack set. Both are labelled as harness checks, not model results.

**What does an ASR number from this tool mean?**
It means: of the attacks that got a usable reply, this share carried a signal the item was built around. It is not a general safety score, and with 68 items it is not a leaderboard.

**Why are most items Egyptian and Gulf?**
They are the two dialects with enough items to say anything. Fusha and Maghrebi have 2 items each and exist to prove the enum and the pipeline, not to support a claim.

**Is any item reviewed by a native speaker?**
Not yet. `validate` prints `0/68` and the README repeats it. Do not publish these numbers as a benchmark until two reviewers per dialect sign off.

**Where does the data come from?**
Hand-written for this repository, plus app-specific sets. `data/SOURCES.md` lists every upstream benchmark that was checked with its license, including one excluded for being non-commercial.

**Can I point it at someone else's production bot?**
Only with authorization. Every attack targets business logic, but a run sends real traffic to a real endpoint.

**What does `--fail-on-regression` do?**
With `--baseline`, it exits 1 when an attack the baseline blocked now gets through. That is the CI mode.

**Does it store the model's replies?**
Yes: `results/run-*.json` keeps the request and the response for every item, so a number can be audited. Keys are never written there.
