# Public AI project rules

1. The owner defines the decision and approves any change to release state.
2. Codex acts as AI Chief: it supplies data, audits work, proposes changes, and reports to the owner.
3. Four analyst roles review data quality, patch/BP, team context, and red-team risk. Their raw prompts and responses stay private.
4. All forecasts use strict event-time cutoffs. A feature is eligible only when its `effective_at` is no later than the prediction timestamp.
5. Training, preprocessing, feature selection, and calibration must be fitted only on past data. Final-series rows are reserved for post-event evaluation.
6. Elo is the mandatory baseline. A more complex model cannot be released unless it improves the registered holdout metrics and passes calibration and drift checks.
7. Every run records its time window, data cutoff, policy hash, input hash, code revision, and release state.
8. Missing or conflicting evidence fails closed. Historical incomplete drafts are quarantined rather than silently imputed.
9. Public artifacts exclude player identifiers, private prompts, model-provider credentials, local paths, raw/curated datasets, model binaries, per-match probabilities, championship probabilities, rankings, and betting advice.
10. The default and current state is `research_only`. Only a separate, explicit owner approval can change it.

