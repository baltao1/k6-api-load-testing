// Smoke test: minimal load, strict correctness. Answers "is the system up and
// behaving?" before we bother pushing real traffic at it.

import http from "k6/http";
import { check, sleep } from "k6";

const BASE = __ENV.BASE_URL || "http://localhost:3000";

export const options = {
  vus: 1,
  duration: "10s",
  thresholds: {
    http_req_failed: ["rate<0.01"], // <1% errors
    http_req_duration: ["p(95)<300"], // p95 under 300ms
    checks: ["rate>0.99"],
  },
};

export default function () {
  const health = http.get(`${BASE}/health`);
  check(health, {
    "health is 200": (r) => r.status === 200,
    "health reports ok": (r) => r.json("status") === "ok",
  });

  const list = http.get(`${BASE}/api/products`);
  check(list, {
    "products is 200": (r) => r.status === 200,
    "products returns an array": (r) => Array.isArray(r.json()),
  });

  sleep(1);
}
