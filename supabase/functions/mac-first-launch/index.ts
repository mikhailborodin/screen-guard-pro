import { captureLaunch } from "./capture.mjs";

Deno.serve((request) => captureLaunch(request, Deno.env.get("POSTHOG_HOST"),
  Deno.env.get("POSTHOG_PROJECT_API_KEY"), fetch));
