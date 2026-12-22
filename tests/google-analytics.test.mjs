import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import test from "node:test";

const measurementId = "G-PE695ZZE0F";

test("index.html includes the Google Analytics tag", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

  assert.match(
    html,
    new RegExp(
      `<script\\s+async\\s+src="https://www\\.googletagmanager\\.com/gtag/js\\?id=${measurementId}"></script>`
    )
  );
  assert.match(html, /window\.gtag = function gtag\(\)/);
  assert.match(html, new RegExp(`gtag\\('config', '${measurementId}'\\);`));
});

test("paywall and payment-success wire GA4 begin_checkout and purchase events", async () => {
  const [analytics, paywall, success] = await Promise.all([
    readFile(new URL("../src/lib/analytics.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/pages/Paywall.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/pages/PaymentSuccess.tsx", import.meta.url), "utf8"),
  ]);

  assert.match(analytics, /"begin_checkout"/);
  assert.match(analytics, /"purchase"/);
  assert.match(analytics, /currency:\s*"USD"/);
  assert.match(paywall, /trackBeginCheckout\(/);
  assert.match(success, /trackPurchase\(/);
});
