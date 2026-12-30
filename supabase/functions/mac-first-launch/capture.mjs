// Public, write-only native endpoint. Never forward client headers or arbitrary properties.
export async function captureLaunch(request, host, key, send) {
  const reply = status => new Response(null, { status });
  if (request.method !== "POST" || request.headers.has("origin")) return reply(403);
  if (request.headers.get("content-type") !== "application/json") return reply(415);
  const size = Number(request.headers.get("content-length"));
  if (!(size > 0 && size <= 128)) return reply(413);
  const data = await request.json().catch(() => null);
  if (!data || Object.keys(data).length !== 2 ||
      typeof data.id !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(data.id) ||
      typeof data.version !== "string" || !/^[0-9]{1,5}[.][0-9]{1,5}[.][0-9]{1,5}$/.test(data.version)) return reply(400);
  if (!["https://us.i.posthog.com","https://eu.i.posthog.com"].includes(host) || !key) return reply(503);
  const batch = [{
    event: data.version === "0.0.0" ? "mac_first_launch_test" : "mac_first_launch",
    uuid: data.id,
    properties: {
      distinct_id: "mac:" + data.id, $insert_id: data.id, version: data.version,
      $process_person_profile: false, $ip: null, $geoip_disable: true,
    },
  }];
  try {
    const response = await send(host + "/batch/", {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(4000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ api_key: key, batch }),
    });
    return reply(response.ok ? 204 : 502);
  } catch {
    return reply(502);
  }
}
