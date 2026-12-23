import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  PROMO_PRODUCTS,
  buildCrossPromoUrl,
  crossPromoHtml,
  getEnabledPromoProducts,
  getPromoProductCopy,
  getPromoSectionCopy,
  hasCrossPromoAnalyticsConsent,
  initializeCrossPromo,
} from "../src/data/crossPromo.mjs";
import { localeList, localizedPath } from "../src/data/locales.mjs";
import { initializeWebTelemetry } from "../src/data/webTelemetry.mjs";
import { loadEdgeFunction } from "./helpers/edge-function.mjs";

const root = dirname(dirname(fileURLToPath(import.meta.url)));

function createCrossPromoMockEnvironment({
  url = "https://privacyblur.co/welcome/?install_id=22222222-2222-4222-8222-222222222222&utm_source=extension_install",
  placement = "welcome_page",
  locale = "en",
  storage = new Map(),
} = {}) {
  const sentTelemetry = [];
  const posthogCaptures = [];
  const docListeners = new Map();
  const observerInstances = [];
  const timers = new Map();
  let nextTimerId = 1;
  let cookieJar = "";

  const parsed = new URL(url);
  const cards = PROMO_PRODUCTS.map((product, index) => {
    const cardListeners = new Map();
    const card = {
      dataset: {
        crossPromoCard: "",
        promoProduct: product.id,
        promoPlacement: placement,
        promoPosition: String(index + 1),
        promoLocale: locale,
      },
      href: buildCrossPromoUrl(product.url, placement, product.id),
      addEventListener(type, fn) {
        if (!cardListeners.has(type)) cardListeners.set(type, []);
        cardListeners.get(type).push(fn);
      },
      removeEventListener(type, fn) {
        cardListeners.set(
          type,
          (cardListeners.get(type) || []).filter((item) => item !== fn),
        );
      },
      dispatchClick(sharedEvent = {}) {
        for (const fn of cardListeners.get("click") || []) {
          fn(sharedEvent);
        }
      },
    };
    return card;
  });

  class MockIntersectionObserver {
    constructor(callback, options) {
      this.callback = callback;
      this.options = options;
      this.observed = new Set();
      this.disconnected = false;
      observerInstances.push(this);
    }
    observe(el) {
      this.observed.add(el);
    }
    unobserve(el) {
      this.observed.delete(el);
    }
    disconnect() {
      this.disconnected = true;
      this.observed.clear();
    }
    trigger(entries) {
      if (this.disconnected) return;
      this.callback(
        entries.filter((entry) => this.observed.has(entry.target)),
        this,
      );
    }
  }

  const win = {
    location: {
      href: parsed.href,
      protocol: parsed.protocol,
      hostname: parsed.hostname,
      pathname: parsed.pathname,
      search: parsed.search,
      hash: parsed.hash,
    },
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => {
        storage.set(k, String(v));
      },
      removeItem: (k) => {
        storage.delete(k);
      },
    },
    sessionStorage: {
      getItem: () => null,
      setItem: () => {},
    },
    crypto: webcrypto,
    IntersectionObserver: MockIntersectionObserver,
    setTimeout(fn, delay) {
      const id = nextTimerId++;
      timers.set(id, { fn, delay });
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
    fetch: async (endpoint, init) => {
      sentTelemetry.push({ endpoint, body: JSON.parse(init.body) });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    },
    posthog: {
      optedOut: false,
      has_opted_out_capturing() {
        return this.optedOut;
      },
      capture(eventName, props) {
        posthogCaptures.push({ eventName, props });
      },
    },
  };

  const doc = {
    defaultView: win,
    referrer: "",
    documentElement: { lang: locale },
    get cookie() {
      return cookieJar;
    },
    set cookie(entry) {
      const [pair] = String(entry).split(";");
      const [k, v] = pair.split("=");
      const map = new Map(
        cookieJar
          .split(";")
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s) => s.split("=")),
      );
      map.set(k.trim(), v ?? "");
      cookieJar = [...map.entries()].map(([ck, cv]) => `${ck}=${cv}`).join("; ");
    },
    querySelectorAll(selector) {
      if (selector === "a[data-cross-promo-card]") return cards;
      return [];
    },
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      docListeners.set(
        type,
        (docListeners.get(type) || []).filter((item) => item !== fn),
      );
    },
  };
  doc.ownerDocument = doc;
  win.document = doc;

  const flushTimers = (minDelay = 0) => {
    for (const [id, item] of [...timers.entries()]) {
      if (item.delay >= minDelay) {
        timers.delete(id);
        item.fn();
      }
    }
  };

  return {
    win,
    doc,
    cards,
    timers,
    flushTimers,
    observerInstances,
    sentTelemetry,
    posthogCaptures,
    storage,
  };
}

test("UTM URL builder produces exact attribution URLs and strips incoming/personal query parameters", () => {
  assert.equal(
    buildCrossPromoUrl("https://calendlab.com/", "welcome_page", "calendlab"),
    "https://calendlab.com/?utm_source=privacyblur&utm_medium=cross_promo&utm_campaign=welcome_page&utm_content=calendlab_card",
  );
  assert.equal(
    buildCrossPromoUrl("https://dicto.me/", "welcome_page", "dicto"),
    "https://dicto.me/?utm_source=privacyblur&utm_medium=cross_promo&utm_campaign=welcome_page&utm_content=dicto_card",
  );
  assert.equal(
    buildCrossPromoUrl("https://calendlab.com/", "uninstall_page", "calendlab"),
    "https://calendlab.com/?utm_source=privacyblur&utm_medium=cross_promo&utm_campaign=uninstall_page&utm_content=calendlab_card",
  );
  assert.equal(
    buildCrossPromoUrl("https://dicto.me/", "uninstall_page", "dicto"),
    "https://dicto.me/?utm_source=privacyblur&utm_medium=cross_promo&utm_campaign=uninstall_page&utm_content=dicto_card",
  );

  // Even if base URL accidentally contains stale query or hash, only clean UTM params remain
  const sanitized = buildCrossPromoUrl(
    "https://calendlab.com/?install_id=secret&email=user@example.com#token",
    "welcome_page",
    "calendlab",
  );
  assert.equal(
    sanitized,
    "https://calendlab.com/?utm_source=privacyblur&utm_medium=cross_promo&utm_campaign=welcome_page&utm_content=calendlab_card",
  );
});

test("product configuration supports enabling/disabling single or all products and custom product additions", () => {
  // Single product enabled preserves layout with --single modifier and position 1
  const singleProducts = PROMO_PRODUCTS.map((p) =>
    p.id === "calendlab" ? { ...p, enabled: false } : p,
  );
  assert.equal(getEnabledPromoProducts(singleProducts).length, 1);
  const singleHtml = crossPromoHtml("welcome_page", "en", singleProducts);
  assert.match(singleHtml, /m-cross-promo-grid--single/);
  assert.match(singleHtml, /Dicto\.me/);
  assert.doesNotMatch(singleHtml, /CalendLab/);
  assert.match(singleHtml, /data-promo-position="1"/);

  // Both products disabled hides the entire section
  const noneProducts = PROMO_PRODUCTS.map((p) => ({ ...p, enabled: false }));
  assert.equal(getEnabledPromoProducts(noneProducts).length, 0);
  assert.equal(crossPromoHtml("welcome_page", "en", noneProducts), "");
  assert.equal(crossPromoHtml("uninstall_page", "ru", noneProducts), "");
});

test("all 16 supported locales render localized cross-promo copy with English fallback and unchanged product names", async () => {
  // Exact Russian copy verification
  const ruWelcome = getPromoSectionCopy("ru", "welcome_page");
  assert.equal(ruWelcome.heading, "Другие продукты нашей команды");
  assert.equal(
    ruWelcome.subtitle,
    "Попробуйте другие инструменты, которые мы создали для продуктивной работы.",
  );

  const ruUninstall = getPromoSectionCopy("ru", "uninstall_page");
  assert.equal(ruUninstall.heading, "Вам также может понравиться");
  assert.equal(
    ruUninstall.subtitle,
    "Познакомьтесь с другими продуктами нашей команды.",
  );

  const ruCalendLab = getPromoProductCopy("ru", "crossPromo.calendlab");
  assert.equal(ruCalendLab.headline, "Планируйте встречи без лишней переписки");
  assert.equal(
    ruCalendLab.description,
    "Подключите календарь и позвольте клиентам и коллегам самостоятельно выбирать удобное время для встречи.",
  );
  assert.equal(ruCalendLab.cta, "Попробовать CalendLab");

  const ruDicto = getPromoProductCopy("ru", "crossPromo.dicto");
  assert.equal(ruDicto.headline, "Превращайте речь в текст");
  assert.equal(
    ruDicto.description,
    "Пишите письма, сообщения и документы голосом. Тратьте меньше времени на набор текста.",
  );
  assert.equal(ruDicto.cta, "Попробовать Dicto.me");

  for (const locale of localeList) {
    for (const placement of ["welcome_page", "uninstall_page"]) {
      const html = crossPromoHtml(placement, locale.code);
      assert.ok(html.length > 300, `${locale.code} ${placement} should render HTML`);
      assert.ok(html.includes("CalendLab"), `${locale.code} must preserve CalendLab name`);
      assert.ok(html.includes("Dicto.me"), `${locale.code} must preserve Dicto.me name`);
      assert.match(html, /target="_blank" rel="noopener noreferrer"/);
      assert.match(html, /width="44" height="44"/);
    }
  }

  // Local SVG logos exist in public/images/products/
  for (const file of ["calendlab.svg", "dicto.svg"]) {
    const filePath = join(root, "public", "images", "products", file);
    const info = await stat(filePath);
    assert.ok(info.size > 200, `${file} should be a valid SVG asset`);
    const svg = await readFile(filePath, "utf8");
    assert.match(svg, /<svg\b/);
  }
});

test("IntersectionObserver tracks impressions per card after 50% visibility for 1000ms, cancels on exit, and deduplicates clicks", () => {
  const env = createCrossPromoMockEnvironment({
    url: "https://privacyblur.co/welcome/",
    placement: "welcome_page",
    locale: "en",
  });

  initializeWebTelemetry(env.doc);
  const baselineRequests = env.sentTelemetry.length; // welcome_viewed
  assert.equal(baselineRequests, 1);

  const cleanup = initializeCrossPromo(env.doc);
  assert.equal(env.observerInstances.length, 1);
  const observer = env.observerInstances[0];
  assert.deepEqual(observer.options.threshold, [0, 0.5]);

  const [calendlabCard, dictoCard] = env.cards;

  // Below 50% visibility does not start timer
  observer.trigger([{ target: calendlabCard, isIntersecting: true, intersectionRatio: 0.45 }]);
  assert.equal(env.timers.size, 0);

  // >= 50% visibility starts 1000ms timer, but leaving before 1000ms cancels it
  observer.trigger([{ target: calendlabCard, isIntersecting: true, intersectionRatio: 0.6 }]);
  assert.equal(env.timers.size, 1);
  observer.trigger([{ target: calendlabCard, isIntersecting: false, intersectionRatio: 0.2 }]);
  assert.equal(env.timers.size, 0);
  env.flushTimers();
  assert.equal(env.posthogCaptures.length, 0);

  // Re-entering >= 50% for full 1000ms emits cross_promo_viewed once for calendlab
  observer.trigger([{ target: calendlabCard, isIntersecting: true, intersectionRatio: 0.75 }]);
  assert.equal(env.timers.size, 1);
  env.flushTimers(1000);

  assert.equal(env.posthogCaptures.length, 1);
  assert.deepEqual(env.posthogCaptures[0], {
    eventName: "cross_promo_viewed",
    props: {
      source_product: "screen_privacy_blur",
      target_product: "calendlab",
      placement: "welcome_page",
      position: 1,
      variant: "default",
      locale: "en",
    },
  });

  // Duplicate intersection on same page view does NOT re-emit
  observer.trigger([{ target: calendlabCard, isIntersecting: true, intersectionRatio: 0.9 }]);
  env.flushTimers();
  assert.equal(env.posthogCaptures.length, 1);

  // Second product tracked independently
  observer.trigger([{ target: dictoCard, isIntersecting: true, intersectionRatio: 0.5 }]);
  env.flushTimers(1000);
  assert.equal(env.posthogCaptures.length, 2);
  assert.equal(env.posthogCaptures[1].props.target_product, "dicto");
  assert.equal(env.posthogCaptures[1].props.position, 2);

  // Clicking card / CTA with shared event object does not duplicate
  const clickEvent = {};
  dictoCard.dispatchClick(clickEvent);
  dictoCard.dispatchClick(clickEvent);
  assert.equal(env.posthogCaptures.length, 3);
  const id = new URL(dictoCard.href).searchParams.get("click_id");
  assert.match(id, /^[a-f0-9-]{36}$/);
  assert.equal(env.sentTelemetry.at(-1).body.click_id, id);
  assert.deepEqual(env.posthogCaptures[2], {
    eventName: "cross_promo_clicked",
    props: {
      click_id: id,
      source_product: "screen_privacy_blur",
      target_product: "dicto",
      placement: "welcome_page",
      position: 2,
      variant: "default",
      locale: "en",
    },
  });

  // First-party webTelemetry pipeline also received all 3 cross-promo events
  const crossPromoTelemetry = env.sentTelemetry
    .slice(baselineRequests)
    .map((req) => req.body.event);
  assert.deepEqual(crossPromoTelemetry, [
    "cross_promo_viewed",
    "cross_promo_viewed",
    "cross_promo_clicked",
  ]);

  dictoCard.dispatchClick({});
  assert.notEqual(new URL(dictoCard.href).searchParams.get("click_id"), id);
  env.flushTimers();
  assert.equal(new URL(dictoCard.href).searchParams.has("click_id"), false);
  cleanup();
});

test("analytics consent preferences suppress cross_promo_viewed and cross_promo_clicked", () => {
  const env = createCrossPromoMockEnvironment({
    url: "https://privacyblur.co/uninstall/",
    placement: "uninstall_page",
    locale: "ru",
  });
  env.storage.set("pb_analytics_consent", "false");
  assert.equal(hasCrossPromoAnalyticsConsent(env.win, env.doc), false);

  initializeCrossPromo(env.doc);
  const observer = env.observerInstances[0];
  observer.trigger([{ target: env.cards[0], isIntersecting: true, intersectionRatio: 0.8 }]);
  env.flushTimers(1000);
  env.cards[0].dispatchClick({});
  assert.equal(env.posthogCaptures.length, 0);
  assert.equal(new URL(env.cards[0].href).searchParams.has("click_id"), false);

  // PostHog opt-out is also respected
  env.storage.delete("pb_analytics_consent");
  assert.equal(hasCrossPromoAnalyticsConsent(env.win, env.doc), true);
  env.win.posthog.optedOut = true;
  assert.equal(hasCrossPromoAnalyticsConsent(env.win, env.doc), false);
});

test("web-telemetry Edge Function forwards cross_promo_viewed and cross_promo_clicked to PostHog with IP stripping", async () => {
  const capturedBatches = [];
  const handler = await loadEdgeFunction(
    "web-telemetry",
    {},
    {
      POSTHOG_PROJECT_API_KEY: "phc_test_key",
      POSTHOG_HOST: "https://eu.i.posthog.com",
    },
    {
      fetch: async (url, init) => {
        capturedBatches.push({ url, body: JSON.parse(init.body) });
        return new Response(JSON.stringify({ status: 1 }), { status: 200 });
      },
    },
  );

  const validRes = await handler(
    new Request("https://example.test/web-telemetry", {
      method: "POST",
      headers: { origin: "https://privacyblur.co", "content-type": "application/json" },
      body: JSON.stringify({
        event: "cross_promo_clicked",
        visitor_id: "11111111-1111-4111-8111-111111111111",
        path: "/uninstall/",
        locale: "en",
        source_product: "screen_privacy_blur",
        target_product: "dicto",
        placement: "uninstall_page",
        position: 2,
        variant: "default",
      }),
    }),
  );
  assert.equal(validRes.status, 200);
  assert.equal(capturedBatches.length, 1);
  const eventPayload = capturedBatches[0].body.batch[0];
  assert.equal(eventPayload.event, "cross_promo_clicked");
  assert.equal(eventPayload.properties.source_product, "screen_privacy_blur");
  assert.equal(eventPayload.properties.target_product, "dicto");
  assert.equal(eventPayload.properties.placement, "uninstall_page");
  assert.equal(eventPayload.properties.position, 2);
  assert.equal(eventPayload.properties.variant, "default");
  assert.equal(eventPayload.properties.locale, "en");
  assert.equal(eventPayload.properties.$ip, null);
  assert.equal(eventPayload.properties.$geoip_disable, true);

  // Invalid placement on cross_promo_viewed rejected
  const invalidPlacementRes = await handler(
    new Request("https://example.test/web-telemetry", {
      method: "POST",
      headers: { origin: "https://privacyblur.co", "content-type": "application/json" },
      body: JSON.stringify({
        event: "cross_promo_viewed",
        visitor_id: "11111111-1111-4111-8111-111111111111",
        path: "/",
        locale: "en",
        source_product: "screen_privacy_blur",
        target_product: "calendlab",
        placement: "home_page",
        position: 1,
        variant: "default",
      }),
    }),
  );
  assert.equal(invalidPlacementRes.status, 400);
});

test("built static Welcome and Uninstall pages contain cross-promo blocks while main landing page does not", async () => {
  const [homeHtml, welcomeEnHtml, welcomeRuHtml, uninstallEnHtml, uninstallRuHtml] =
    await Promise.all([
      readFile(join(root, "dist", "index.html"), "utf8"),
      readFile(join(root, "dist", "welcome", "index.html"), "utf8"),
      readFile(join(root, "dist", localizedPath("/welcome/", "ru").slice(1), "index.html"), "utf8"),
      readFile(join(root, "dist", "uninstall", "index.html"), "utf8"),
      readFile(join(root, "dist", localizedPath("/uninstall/", "ru").slice(1), "index.html"), "utf8"),
    ]);

  assert.doesNotMatch(homeHtml, /data-cross-promo-section/);

  assert.match(welcomeEnHtml, /data-cross-promo-section="welcome_page"/);
  assert.match(welcomeEnHtml, /More tools from our team/);
  assert.match(
    welcomeEnHtml,
    /https:\/\/calendlab\.com\/\?utm_source=privacyblur&amp;utm_medium=cross_promo&amp;utm_campaign=welcome_page&amp;utm_content=calendlab_card/,
  );
  assert.match(
    welcomeEnHtml,
    /https:\/\/dicto\.me\/\?utm_source=privacyblur&amp;utm_medium=cross_promo&amp;utm_campaign=welcome_page&amp;utm_content=dicto_card/,
  );

  assert.match(welcomeRuHtml, /Другие продукты нашей команды/);
  assert.match(welcomeRuHtml, /Попробовать CalendLab/);
  assert.match(welcomeRuHtml, /Попробовать Dicto\.me/);

  assert.match(uninstallEnHtml, /data-cross-promo-section="uninstall_page"/);
  assert.match(uninstallEnHtml, /You might also like/);
  assert.match(
    uninstallEnHtml,
    /https:\/\/calendlab\.com\/\?utm_source=privacyblur&amp;utm_medium=cross_promo&amp;utm_campaign=uninstall_page&amp;utm_content=calendlab_card/,
  );
  assert.match(
    uninstallEnHtml,
    /https:\/\/dicto\.me\/\?utm_source=privacyblur&amp;utm_medium=cross_promo&amp;utm_campaign=uninstall_page&amp;utm_content=dicto_card/,
  );

  assert.match(uninstallRuHtml, /Вам также может понравиться/);
});

test("conversion origins accept only their own minimal payload and never stitch a visitor", async () => {
  const events = [];
  const handle = await loadEdgeFunction("web-telemetry", {}, {
    POSTHOG_PROJECT_API_KEY: "test", POSTHOG_HOST: "https://us.i.posthog.com",
  }, { fetch: async (_, init) => {
    events.push(...JSON.parse(init.body).batch);
    return new Response("{}");
  } });
  const id = "29d17232-e17d-407a-a847-c8d09d288ecc";
  const send = (origin, event, extra = {}) => handle(new Request("https://example.test/", {
    method: "POST", headers: { origin },
    body: JSON.stringify({ event, placement: "welcome_page", click_id: id, ...extra }),
  }));
  for (const [origin, event, product] of [
    ["https://calendlab.com", "cross_promo_registered", "calendlab"],
    ["https://dicto.me", "cross_promo_download_clicked", "dicto"],
  ]) {
    assert.equal((await send(origin, event)).status, 200);
    const props = events.at(-1).properties;
    assert.equal(props.click_id, id);
    assert.equal(props.target_product, product);
    assert.equal(props.$process_person_profile, false);
    assert.equal(props.$ip, null);
    assert.equal((await send(origin, event, { visitor_id: id })).status, 400);
    assert.equal((await send(origin, event, { click_id: "bad" })).status, 400);
    assert.equal((await send(origin, "cross_promo_clicked")).status, 400);
  }
  assert.equal((await send("https://dicto.me", "cross_promo_registered")).status, 400);
  assert.equal(events.length, 2);
});
