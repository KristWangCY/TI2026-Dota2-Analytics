# Methodology

## Research question

The project asked whether chronologically valid team, patch, and draft features could improve final-stage Dota 2 forecasts over a simple Elo baseline, and whether a separate draft model added information after the pick/ban phase.

The study window was 7 April through 14 August 2026. The final series was held out for post-event evaluation.

## Data acquisition and identity

OpenDota supplied professional match metadata and match-detail draft actions. Official TI pages supplied the authoritative event schedule and result check; Liquipedia was used as a human cross-check only. Every candidate record was keyed by match ID and normalized to UTC.

The public collector intentionally drops player rows. The controlled research environment kept player-level records only for identity and roster-continuity checks; those rows are not part of this release.

## Quality contract

A usable record must satisfy all applicable checks:

- one unique match ID;
- start time inside the registered window and not in the future;
- two distinct teams and a valid winner side;
- ten player rows in the controlled environment;
- a coherent, ordered draft; a complete modern draft contains 24 actions;
- no unresolved source conflict;
- stable canonical-input hash;
- plausible duration, with historical outliers explicitly reviewed.

Three historical maps without complete draft actions were quarantined from BP analysis. Six duration outliers were reviewed rather than silently deleted.

## Temporal design

Random train/test splitting was forbidden. Each feature had an event timestamp and could be joined only when its effective time was not later than the prediction cutoff. Preprocessors, feature selection, calibration, and model fitting were restricted to training folds.

The final-series result, duration, final score, final placement, and that map's draft were forbidden from pre-match features. Post-draft evaluation was a separate task and could see the completed draft, but not the map result.

## Models and metrics

Elo was registered as the mandatory baseline. The v3 pre-match candidate combined pre-cutoff team strength, recent form, roster continuity, opponent strength, and version-aware signals. A separate post-draft candidate added only draft information available after BP completed.

Evaluation used log loss and Brier score as primary probabilistic metrics, with accuracy, ROC-AUC, and expected calibration error as diagnostics. A complex model needed to improve on Elo and pass calibration, drift, leakage, and incremental-value gates before release.

## Frozen holdout result

On the 88-map live-v2 holdout:

| Model | Log loss | Brier | Accuracy | ROC-AUC | ECE |
|---|---:|---:|---:|---:|---:|
| Elo | 0.6773 | 0.2419 | 0.6023 | 0.6047 | 0.0647 |
| v3 pre-match | 0.6830 | 0.2448 | — | 0.5845 | — |
| post-draft | 0.7103 | 0.2583 | — | 0.4997 | — |

Lower log loss and Brier are better; higher ROC-AUC is better. v3 did not beat Elo, the post-draft candidate did not add validated value, and calibration was rejected. Consequently, no public probability product was released.

## BP evaluation

The final-series BP review used two grains:

1. **Focus-pool coverage:** four frozen focus heroes × five maps = 20 hero-map opportunities. Sixteen were present, or 80% coverage.
2. **Exact action checks:** Vision first-phase bans matched 3 of 18 predicted actions; Spirit matched 4 of 17. Each side's first-pick match was 1 of 5.

The first figure describes strategic-pool overlap, not exact draft accuracy. The exact-action results show that order- and team-specific BP prediction remained weak.

## Reproduction notes

This public repository reproduces the collection contract, offline quality checks, policy scan, and release-state decision. The aggregate metrics above are a frozen export from the controlled run. Raw data, per-map predictions, model binaries, player rows, and AI-review transcripts remain private by design.

