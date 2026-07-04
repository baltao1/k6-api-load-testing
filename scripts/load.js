// Load test: a realistic browse-then-order journey under a ramping user load.
// Thresholds encode the SLOs — if p95 latency or error rate breach them, the
// script exits non-zero and fails the CI job.

import http from "k6/http";
import { check, group, sleep } from "k6";
import { Trend, Rate } from "k6/metrics";

const BASE = __ENV.BASE_URL || "http://localhost:3000";

// Custom metrics let us track the business-critical path separately.
const orderLatency = new Trend("order_latency", true);
const orderSuccess = new Rate("order_success");

export const options = {
  scenarios: {
    browse_and_order: {
      executor: "ramping-vus",
      startVUs: 0,
      stages: [
        { duration: "20s", target: 20 }, // ramp up
        { duration: "40s", target: 20 }, // sustain
        { duration: "10s", target: 0 }, // ramp down
      ],
      gracefulRampDown: "5s",
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<500", "p(99)<800"],
    order_latency: ["p(95)<500"],
    order_success: ["rate>0.99"],
    checks: ["rate>0.99"],
  },
};

export default function () {
  group("browse catalogue", () => {
    const list = http.get(`${BASE}/api/products`);
    check(list, { "catalogue 200": (r) => r.status === 200 });

    const id = Math.floor(Math.random() * 50) + 1;
    const detail = http.get(`${BASE}/api/products/${id}`);
    check(detail, { "detail 200": (r) => r.status === 200 });
    sleep(Math.random() * 0.5);
  });

  group("place order", () => {
    const productId = Math.floor(Math.random() * 50) + 1;
    const res = http.post(
      `${BASE}/api/orders`,
      JSON.stringify({ productId, quantity: Math.floor(Math.random() * 3) + 1 }),
      { headers: { "Content-Type": "application/json" } }
    );
    orderLatency.add(res.timings.duration);
    const ok = check(res, {
      "order created (201)": (r) => r.status === 201,
      "order has total": (r) => typeof r.json("total") === "number",
    });
    orderSuccess.add(ok);
    sleep(Math.random() * 0.5);
  });
}
