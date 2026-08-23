# TI 2026 final postmortem

## Outcome

Team Spirit defeated Team Vision **3–2** in the TI 2026 Grand Final after beating Yandex **2–0** in the lower-bracket final. This postmortem evaluates the frozen research workflow against the final series; it does not create a new post-event prediction.

## What held up

- Match identity and event coverage were current through the final.
- No duplicate IDs, source conflicts, future rows, player-coverage failures, or hash mismatches remained in the controlled dataset.
- The four-hero strategic focus pool appeared in 16 of 20 possible hero-map slots across five maps.
- Independent data, patch/BP, team, and red-team reviews reached the same release decision.

## What failed

- The v3 pre-match candidate did not beat Elo on the live-v2 holdout.
- The post-draft model showed no incremental value and had near-random holdout discrimination.
- Calibration did not meet the release threshold.
- Exact BP action prediction was weak: first-phase ban hits were 3/18 for Vision and 4/17 for Spirit; first-pick hits were 1/5 for each team.

## Interpretation

The project identified a strategically relevant hero cluster, but did not reliably assign precise bans, first picks, or sequence choices to each team. That distinction matters: pool-level awareness is a scouting aid, while action-level BP forecasting is the actual predictive problem.

Likewise, adding more features did not automatically create a better model. Elo remained the stronger reference on this holdout. The proper response is to preserve the negative result, improve the experimental design, and avoid publishing probabilities that did not pass calibration and baseline gates.

## Next research iteration

- Register BP metrics before the event at action, phase, hero, and team grains.
- Increase the version-specific sample and explicitly model patch-transition uncertainty.
- Treat roster continuity and stand-in changes as time-versioned entities.
- Use nested chronological validation for feature selection and calibration.
- Evaluate draft models against simple frequency and team-priority baselines, not only against each other.
- Keep tournament outcome reporting separate from pre-match forecast artifacts.

The release remains **research-only** and is not betting advice.

