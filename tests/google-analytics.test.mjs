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

test("checkout waits for GA processing but releases payment on timeout, missing tag or error", async () => {
  const { default: ts } = await import("typescript");
  const { runInNewContext } = await import("node:vm");
  const source = await readFile(new URL("../src/lib/analytics.ts", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const api = {};
  let timer, delay;
  const window = {
    setTimeout(fn, ms) {
      delay = ms;
      timer = fn;
      return 1;
    },
    clearTimeout() { timer = undefined; },
  };
  runInNewContext(outputText, { URL, window, exports: api, require: () => ({}) });
  const start = () => api.trackBeginCheckout({ billingInterval: "month", paywallFeature: "smart-auto-blur" });
  await start();
  assert.equal(timer, undefined);
  window.gtag = () => { throw new Error("blocked"); };
  await start();
  assert.equal(timer, undefined);

  const calls = [];
  window.gtag = (...args) => calls.push(args);
  let done = false;
  const pending = start().then(() => { done = true; });
  await Promise.resolve();
  assert.equal(done, false);
  assert.equal(calls.length, 1);
  const [command, event, payload] = calls[0];
  assert.equal(command, "event");
  assert.equal(event, "begin_checkout");
  assert.equal(payload.value, 5);
  assert.equal(payload.items[0].item_id, "pro_monthly");
  payload.event_callback();
  await pending;
  assert.equal(timer, undefined);

  const stalled = start();
  assert.equal(delay, 1500);
  timer();
  await stalled;
  calls[1][2].event_callback();
  assert.equal(calls.length, 2);

  let notify;
  let disconnected = false;
  window.PerformanceObserver = class {
    static supportedEntryTypes = ["resource"];
    constructor(callback) { notify = callback; }
    observe() {}
    disconnect() { disconnected = true; }
  };
  const tracked = start();
  calls[2][2].event_callback();
  assert.equal(delay, 5500);
  const collect = (event) => notify({
    getEntries: () => [{ name: `https://analytics.google.com/g/collect?tid=${measurementId}&en=${event}` }],
  });
  collect("page_view");
  assert.equal(disconnected, false);
  collect("begin_checkout");
  await tracked;
  assert.equal(disconnected, true);
  assert.equal(timer, undefined);

  disconnected = false;
  const missingRequest = start();
  calls[3][2].event_callback();
  timer();
  await missingRequest;
  assert.equal(disconnected, true);
});
