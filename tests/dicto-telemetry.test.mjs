import test from "node:test";
import assert from "node:assert/strict";
import { loadEdgeFunction } from "./helpers/edge-function.mjs";

test("Dicto sends only known landing events and bounded properties", async () => {
  const captured = [];
  const handle = await loadEdgeFunction("web-telemetry", {}, {
    POSTHOG_PROJECT_API_KEY: "test", POSTHOG_HOST: "https://eu.i.posthog.com",
  }, { fetch: async (_, init) => {
    captured.push(...JSON.parse(init.body).batch);
    return new Response("{}");
  } });
  const tab_id = "d84e2dc0-024f-4f9c-a2d8-6d46a30d7281";
  const send = (event, fields = {}, origin = "https://dicto.me") =>
    handle(new Request("https://example.test/", {
      method: "POST", headers: { origin }, body: JSON.stringify({ event, tab_id, ...fields }),
    }));
  const events = {
    $pageview: {}, dicto_demo_started: { demo_mode: "meeting" }, dicto_install_opened: {},
    dicto_download_clicked: { placement: "hero", race: "idle" },
    dicto_race_ready: { challenge: true }, dicto_race_started: { challenge: false },
    dicto_race_finished: { challenge: true, winner: "draw" },
    dicto_challenge_clicked: {}, dicto_challenge_opened: {},
  };
  for (const [event, fields] of Object.entries(events)) {
    assert.equal((await send(event, fields)).status, 200);
    assert.deepEqual(captured.at(-1), { event, properties: {
      ...fields, distinct_id: "dicto:" + tab_id, product: "dicto",
      $current_url: "https://dicto.me/", $host: "dicto.me", $pathname: "/",
      $process_person_profile: false, $ip: null, $geoip_disable: true,
    } });
  }
  for (const dicto_source of ["djangolabs", "calendlab_ru", "calendlab_com", "privacyblur",
    "privacyblur_welcome", "privacyblur_uninstall", "other", "unknown"]) {
    assert.equal((await send("$pageview", { dicto_source })).status, 200);
    assert.equal(captured.at(-1).properties.dicto_source, dicto_source);
  }
  const beforeInvalid = captured.length;
  for (const args of [
    ["$pageview", { dicto_source: "https://example.com/private" }],
    ["$pageview", { dicto_source: ["privacyblur"] }],
    ["$pageview", { dicto_source: null }],
    ["$pageview", { tab_id: "invalid" }], ["$pageview", { text: "sensitive" }],
    ["dicto_race_finished", { winner: "voice" }], ["dicto_race_started", { challenge: "true" }],
    ["dicto_demo_started", { demo_mode: "unknown" }], ["site_landing_viewed"],
    ["$pageview", {}, "https://calendlab.com"], ["$pageview", {}, "https://privacyblur.co"],
  ]) assert.equal((await send(...args)).status, 400);
  assert.equal(captured.length, beforeInvalid);
});
