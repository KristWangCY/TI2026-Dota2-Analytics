# TI 2026 Dota 2 Analytics

A public-safe, reproducible postmortem of a Dota 2 match and draft-analysis project covering **7 April to 14 August 2026**, followed by a frozen final-series evaluation. The repository focuses on data contracts, temporal validation, baseline comparison, draft audit, and responsible release controls.

> **Status: `research_only`.** This repository does not publish match probabilities, championship probabilities, team rankings, betting odds, player-level rows, private model artifacts, or internal AI-agent transcripts.

## What the project found

- The controlled research dataset contained **1,054 maps**, including **147 TI maps**; **1,051/1,054** maps had complete draft records.
- The final was **Team Spirit 3–2 Team Vision**.
- The pre-match v3 model did **not** outperform the Elo baseline on the live-v2 holdout.
- The post-draft model added no validated incremental value, and the calibration gate failed.
- A four-hero focus list overlapped with **16 of 20 hero-map opportunities** across the five-map final. This is a retrospective coverage statistic, **not 80% BP accuracy**. Exact first-phase bans and first picks were much weaker.

The honest outcome is a useful negative result: disciplined data and governance survived contact with the event, while the more complex models did not earn release status.

## Repository map

```text
.
├── data/public/                 # aggregate, de-identified evidence only
├── docs/public/                # methodology, governance, and postmortem
├── governance/                 # machine-readable feature/release policy
├── reports/public_summary.json # frozen public result
├── scripts/public/             # collector, DQ audit, and release gates
└── tests/public/               # offline fixtures and policy tests
```

## Quick start

Requirements: Node.js 22 or later. The public validation path has no runtime dependencies.

```bash
npm test
npm run gates
npm run boundary
```

To collect a new, explicitly bounded OpenDota snapshot without player rows:

```bash
npm run collect -- --start 2026-04-07 --end 2026-08-14 --output data/raw/matches.json
npm run quality -- data/raw/matches.json --start 2026-04-07 --end 2026-08-14
```

Collection is network-dependent and should respect current OpenDota limits. CI uses an offline fixture.

## Reproducibility boundary

The public code reproduces the data contract, sanitized collection, quality checks, and release decision. The frozen aggregate metrics come from the controlled research run described in [the methodology](docs/public/METHODOLOGY.md). Raw match/player tables, private prompts, per-match predictions, model binaries, and internal reports are intentionally not published.

## 中文说明

这是 TI 2026 Dota 2 数据分析项目的公开脱敏版。项目覆盖 2026 年 4 月 7 日至 8 月 14 日的研究时间窗，并在决赛结束后进行冻结评估。公开仓库提供数据采集、质量审计、时间泄漏防护和发布门禁，但不公开比赛胜率、冠军概率、战队排名、玩家明细或 AI Agent 原始记录。

核心结论不是“复杂模型预测成功”，而是：Elo 基线仍然更可靠，v3 与 post-draft 模型没有通过门禁，因此项目保持 `research_only`。完整复盘见 [FINAL_POSTMORTEM.md](docs/public/FINAL_POSTMORTEM.md)。

## License and attribution

Original code and documentation are MIT-licensed. Third-party data and trademarks are not. Read [NOTICE.md](NOTICE.md) before collecting or redistributing data.

