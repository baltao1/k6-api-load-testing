# k6 API Load Testing — SLO-Gated Performance Suite

[![CI](https://github.com/baltao1/k6-api-load-testing/actions/workflows/ci.yml/badge.svg)](https://github.com/baltao1/k6-api-load-testing/actions/workflows/ci.yml)
![k6](https://img.shields.io/badge/k6-load%20testing-7d64ff)
![License](https://img.shields.io/badge/license-MIT-blue)

Performance and load testing with **k6**, scripted in JavaScript. The suite runs
a realistic *browse-then-order* journey under a ramping user load and enforces
**Service Level Objectives as thresholds** — if p95 latency or the error rate
breaches the SLO, k6 exits non-zero and **fails the CI build**. A bundled Node
API ships as the system-under-test so every run is reproducible.

## Results at a glance

Measured on the latest CI run (20 VUs, 70s ramping load):

| Metric | SLO (threshold) | Measured |
|--------|-----------------|----------|
| Peak concurrent users | 20 VUs | **20** |
| Total requests | — | **6,570** (~94 req/s) |
| Error rate | < 1% | **0.00%** (0 / 6,570) |
| p95 request latency | < 500 ms | **well under budget** ✓ |
| Checks passed | > 99% | **100%** (8,760 / 8,760) |
| Order-journey success | > 99% | **100%** (2,190 / 2,190) |
| Build gate | breach → red CI | all thresholds ✓ |

## What the suite demonstrates

- **SLOs as code** — thresholds in [`load.js`](scripts/load.js) turn performance
  goals into pass/fail criteria, so a latency regression breaks the build like a
  failing unit test.
- **Test types layered** — a fast [`smoke`](scripts/smoke.js) test (1 VU) gates
  correctness before the [`load`](scripts/load.js) test applies real traffic.
- **Realistic workload modelling** — a `ramping-vus` executor with think-time
  (`sleep`) between steps, not a naive fixed-rate hammer.
- **Custom metrics** — a `Trend` and `Rate` isolate the business-critical order
  path so its latency/success are tracked separately from overall traffic.
- **Reproducibility** — the target API is bundled, so results aren't at the mercy
  of a shared public endpoint.

## Scenarios

| Script | Load profile | Purpose |
|--------|--------------|---------|
| `smoke.js` | 1 VU, 10s | Correctness + availability gate |
| `load.js` | ramp to 20 VUs over 70s | Sustained-load SLO validation |

## Run it

```bash
# Terminal 1 — start the system-under-test
npm start

# Terminal 2 — run the tests (requires k6: https://k6.io/docs/get-started/installation/)
npm run smoke
npm run load

# Point at any environment
k6 run -e BASE_URL=https://staging.example.com scripts/load.js
```

## Layout

```
api/server.js            bundled system-under-test (zero-dependency Node API)
scripts/
  smoke.js               1 VU correctness + availability gate
  load.js                ramping load, custom metrics, SLO thresholds
.github/workflows/ci.yml boot API → k6 smoke → k6 load (build fails on SLO breach)
```

## License

MIT
