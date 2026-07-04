// Zero-dependency HTTP API used as the system-under-test for the k6 load
// scripts. Bundling the target in the repo keeps the load tests reproducible:
// anyone can `npm start` and hit the same endpoints CI does.

const http = require("http");

const PORT = process.env.PORT || 3000;

const products = Array.from({ length: 50 }, (_, i) => ({
  id: i + 1,
  name: `Product ${i + 1}`,
  price: Number((5 + Math.random() * 95).toFixed(2)),
  inStock: i % 4 !== 0,
}));

function send(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(payload),
  });
  res.end(payload);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (req.method === "GET" && url.pathname === "/health") {
    return send(res, 200, { status: "ok" });
  }

  if (req.method === "GET" && url.pathname === "/api/products") {
    const inStock = url.searchParams.get("inStock");
    let result = products;
    if (inStock === "true") result = products.filter((p) => p.inStock);
    return send(res, 200, result);
  }

  const match = url.pathname.match(/^\/api\/products\/(\d+)$/);
  if (req.method === "GET" && match) {
    const product = products.find((p) => p.id === Number(match[1]));
    return product
      ? send(res, 200, product)
      : send(res, 404, { error: "product not found" });
  }

  if (req.method === "POST" && url.pathname === "/api/orders") {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      try {
        const { productId, quantity } = JSON.parse(raw || "{}");
        if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity < 1) {
          return send(res, 422, { error: "productId and quantity (>=1) are required" });
        }
        const product = products.find((p) => p.id === productId);
        if (!product) return send(res, 404, { error: "product not found" });
        return send(res, 201, {
          orderId: Math.floor(Math.random() * 1e6),
          productId,
          quantity,
          total: Number((product.price * quantity).toFixed(2)),
        });
      } catch {
        return send(res, 400, { error: "malformed JSON" });
      }
    });
    return;
  }

  send(res, 404, { error: "not found" });
});

server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`SUT api listening on http://localhost:${PORT}`);
});
