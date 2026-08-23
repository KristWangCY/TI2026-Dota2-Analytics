# Governance and analyst workflow

## Roles

The project used four independent review seats under an AI Chief:

| Seat | Responsibility |
|---|---|
| Data analyst | Match IDs, roster changes, duplicates, source conflicts, and anomalies |
| Patch/BP analyst | Patch context, hero priority, composition counters, and version drift |
| Team analyst | Roster continuity, recent form, hero pools, and opponent strength |
| Red-team reviewer | Leakage, overconfidence, model drift, and contradictions |

The AI Chief supplied evidence, resolved data requests, audited conclusions, and escalated release decisions to the owner. Raw model-provider conversations are not public evidence; only structured, independently checkable conclusions can enter a report.

## Six release controls

1. **Data quality:** identity, completeness, conflicts, hashes, and quarantine status.
2. **Temporal integrity:** no future rows, target leakage, or cross-period fitting.
3. **Baseline value:** candidate model must improve on registered Elo metrics.
4. **Calibration:** probabilities must pass the registered calibration threshold.
5. **Draft increment:** post-draft features must add out-of-sample value.
6. **Human authorization:** the owner must explicitly approve any release-state change.

Any failed technical control keeps the project `research_only`; the owner-control is necessary but cannot turn a failed model into a validated one.

## Public-release boundary

The repository is built from a clean allowlist. It excludes:

- raw and curated datasets;
- player or account identifiers;
- per-match or tournament probabilities;
- team power rankings and odds;
- prompts, responses, chain-of-thought, and meeting transcripts;
- API keys, local paths, logs, and model binaries;
- third-party logos, screenshots, and copied website content.

This boundary is tested in CI and is intentionally stricter than the private research workspace.

