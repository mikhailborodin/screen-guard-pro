import { upgradeSeoPages } from "./upgradeSeoPages.mjs";
export const siteUrl = "https://privacyblur.co";

export const extensionUrl =
  "https://chromewebstore.google.com/detail/screen-privacy-blur/pfngjkakgncabcfjdknjacpnbidjlldm";

export const seoPages = [
  ...upgradeSeoPages,
  {
    path: "/privacy-policy/",
    group: "Trust",
    eyebrow: "Privacy Policy",
    title: "Privacy Policy for Screen Privacy Blur",
    seoTitle: "Data Protection Policy | Screen Privacy Blur",
    description:
      "Learn how Screen Privacy Blur protects screen privacy without collecting screen content, browsing activity, or personal files.",
    sections: [
      {
        title: "What we collect",
        body:
          "The extension does not upload screen content, browsing history, screenshots, recordings, passwords, API keys or form fields for product analytics. Detection and visual masking run locally. Replacement scenarios may save the original and fictional values you select in your local browser profile so you can reuse a demonstration.",
      },
      {
        title: "Mac downloads and first launch",
        body:
          "We use Supabase and PostHog to count clicks on Mac download links by page and button. A click does not confirm a completed download. The homepage uses its website visitor ID and attribution data. The desktop page generates a random ID for each click and sends the page, button, platform and language. Starting with Mac version 0.3.1, the distributed app automatically attempts one HTTPS report without a prompt on its first launch per macOS user, including after upgrading from a version without this feature. It sends only the app version and a random one-time event ID through Supabase to PostHog. We do not link this ID to website clicks, create a Mac user profile or forward your IP address to PostHog. Network providers can receive connection information and keep access logs. An empty local marker prevents retries, even after an offline launch. Removing the marker resets this behavior. Documents, file names, keys, screen content and blur settings are never included. Document processing and screen blur work offline.",
      },
      {
        title: "Extension usage analytics from version 2.7.3",
        body:
          "Version 2.7.3 offers optional product analytics to measure use of the extension and its protection features. Analytics are off until you explicitly enable them in the extension panel. Declining does not disable protection features. After consent, each Chrome profile receives a random installation identifier stored in chrome.storage.local; it is not synchronized between profiles. Events contain only the event name, installation identifier, cached Pro status, extension version and interface language. A paywall event also identifies the protection feature that opened it. An activity request is attempted at most once per UTC day, following an interaction such as opening the panel, pressing Alt+B or using a protection feature. Starting the background worker or restoring saved protection does not count as activity.",
      },
      {
        title: "Analytics processors and installation links",
        body:
          "Extension analytics are sent over HTTPS to our Supabase backend and processed in PostHog. Installation identifiers are pseudonymous, not fully anonymous. After consent, welcome, upgrade and uninstall links can carry the installation identifier and extension version to privacyblur.co so those interactions can be associated with the same installation. No visited-site URLs or domains, page text, form values, screenshots, selectors, subscription tokens or credentials are included in extension analytics. We disable IP and location enrichment on the PostHog capture payload and do not forward the user's IP in it. Service providers still receive network connection information and may retain operational access logs under their own settings.",
      },
      {
        title: "How analytics are used and retained",
        body:
          "We use product analytics to understand and improve the extension's disclosed functionality. We do not sell this data, use it for advertising or behavioral ad profiles, or transfer it for unrelated purposes. Supabase and PostHog process it as service providers. Received analytics are subject to the configured analytics-project retention settings; infrastructure logs have separate retention settings. You can turn analytics off again in the extension panel to stop future analytics and remove the local identifier from future website links. Turning it off does not undo requests already sent. Clearing extension data or uninstalling removes the local installation identifier but does not automatically delete events already received by the analytics service. Contact support about access or deletion, providing the installation identifier if available so the relevant data can be located.",
      },
      {
        title: "How blur works",
        body:
          "Manual blur and Smart Auto Blur run locally in your browser. Blur rules are applied on-device before you share your screen, join a call, or record a walkthrough.",
      },
      {
        title: "Support and billing",
        body:
          "If you contact support or purchase Pro, the information you submit for that workflow is handled only to respond to your request, complete checkout, or verify subscription status. The website uninstall survey sends your selected reason and an optional, explicitly submitted website domain to website analytics; the entered URL path, query, and fragment are removed.",
      },
      {
        title: "Data retention, user controls, and enterprise compliance",
        body:
          "Blur processing and replacement scenarios stay in the browser. Extension preferences and site presets may use Chrome storage.sync and follow your Chrome synchronization settings; replacement scenarios, subscription credentials, installation identifiers and the daily activity marker use storage.local. Clearing a blur or stopping protection does not delete your saved scenarios or previously received analytics. Uninstalling removes the extension's local data. Evaluate your organization's own compliance requirements and the actual data flows before use; this policy does not certify compliance with a security standard.",
      },
    ],
    bullets: [
      "No screen recording or screenshot upload",
      "No sale of personal information",
      "No behavioral ad profiling",
      "Support messages are used only for support follow-up",
    ],
  },
  {
    path: "/terms/",
    group: "Trust",
    eyebrow: "Terms of Service",
    title: "Terms of Service for Screen Privacy Blur",
    seoTitle: "Terms of Service | Screen Privacy Blur",
    description:
      "Terms for using Screen Privacy Blur, including free manual blur features and an optional Smart Auto Blur Pro subscription.",
    sections: [
      {
        title: "Use of the extension",
        body:
          "You may use Screen Privacy Blur to obscure sensitive information during screen sharing, calls, demos, and recordings. Review your screen before sharing confidential material.",
      },
      {
        title: "Pro subscription",
        body:
          "Smart Auto Blur Pro is an optional paid feature that helps identify common sensitive field types. It is a convenience layer, not a guarantee that every sensitive item will be hidden.",
      },
      {
        title: "Availability",
        body:
          "The extension is provided as-is. We may improve, modify, or discontinue features, while local privacy-preserving processing remains a core product constraint.",
      },
      {
        title: "License scope, presenter responsibility, and billing terms",
        body:
          "Your free or Smart Auto Blur Pro license grants a non-exclusive right to install and use the Chrome extension and optional macOS desktop overlay for legitimate business presentations, customer support calls, software development reviews, and educational recordings. Because modern web applications frequently change their DOM structure and dynamic notifications can appear outside the browser window, the presenter remains solely responsible for visually inspecting the active tab or desktop display prior to initiating a live broadcast or publishing a recorded video.",
      },
    ],
    bullets: [
      "Use the extension only for lawful purposes",
      "Verify your screen before sharing confidential material",
      "Do not rely on automation as your only security control",
      "Contact support for billing or product questions",
    ],
  },
  {
    path: "/data-collection/",
    group: "Trust",
    eyebrow: "Data Collection",
    title: "What Screen Privacy Blur collects",
    seoTitle: "Zero Data Upload Policy | Screen Privacy Blur",
    description:
      "Screen Privacy Blur is local-first: it does not upload screen content, page text, screenshots, recordings, passwords, or API keys.",
    sections: [
      {
        title: "Screen content",
        body:
          "Screen Privacy Blur does not send your screen, page text, form values, DOM content, screenshots, or recordings to our servers.",
      },
      {
        title: "Website analytics",
        body:
          "The marketing site may use Google Analytics to understand page visits. The optional uninstall survey sends your selected reason and, only if you submit it, a website domain to website analytics. Paths, query strings, and fragments from that optional URL are removed. This does not give the extension access to your screen content.",
      },
      {
        title: "Support requests",
        body:
          "When you submit the support form, we receive the name, email, topic, message, page URL, and browser user agent you submit so we can reply.",
      },
      {
        title: "Strict separation between browser extension and marketing site",
        body:
          "The packaged Chrome extension uses bundled code under Manifest V3 and does not include the PostHog JavaScript SDK, autocapture, session replay or remote executable scripts. From version 2.7.3, after you explicitly enable analytics in the extension panel, its Supabase backend can forward limited product events to PostHog: a pseudonymous installation identifier, event name, cached Pro status, version, interface language and, for a paywall event, the feature name. Extension analytics contain no visited-site URLs or domains, page text, form values, DOM selectors or replacement values. Saved replacement scenarios remain in local extension storage until removed by the user or by uninstalling.",
      },
    ],
    bullets: [
      "Extension blur processing stays in the browser",
      "Support form data is intentionally submitted by the user",
      "Billing status checks are limited to subscription verification",
      "Marketing analytics are separate from extension screen protection",
    ],
  },
  {
    path: "/permissions/",
    group: "Trust",
    eyebrow: "Permissions",
    title: "Why Screen Privacy Blur needs browser permissions",
    seoTitle: "Browser Permissions Guide | Screen Privacy Blur",
    description:
      "Understand how Screen Privacy Blur uses browser permissions for local blur overlays, saved preferences, billing, and support.",
    sections: [
      {
        title: "Page access",
        body:
          "The extension needs page access to place blur overlays on top of sensitive areas. That access is used locally for the current browsing experience.",
      },
      {
        title: "Storage",
        body:
          "Chrome storage remembers preferences, site presets and Pro status. Some preferences and site presets use storage.sync and follow your Chrome synchronization settings. Replacement scenarios, subscription credentials, the per-profile installation identifier and the daily analytics marker use storage.local.",
      },
      {
        title: "Network calls",
        body:
          "The extension contacts Supabase for subscription verification, intentionally submitted support requests and, from version 2.7.3, optional product analytics after explicit consent. Upgrade links open the website paywall. Analytics are forwarded server-side to PostHog; the PostHog SDK is not included in the extension. Screen content is not uploaded for blur processing.",
      },
      {
        title: "Manifest V3 technical breakdown for security reviewers",
        body:
          "Screen Privacy Blur requests activeTab, tabs, scripting, storage and sidePanel. These let it identify the target tab, apply bundled protection code, remember settings and keep controls beside the page. The existing https://*.supabase.co/* host permission supports backend requests. Optional site permissions are requested for replacement scenarios that must remain protected across page reloads. Version 2.7.3 does not add permissions or host permissions for analytics.",
      },
    ],
    bullets: [
      "Permissions support overlays and preferences",
      "Blur processing does not require uploading page content",
      "Saved preferences stay scoped to the extension experience",
      "Billing calls are separate from screen data",
    ],
  },
  {
    path: "/use-cases/screen-sharing/",
    group: "Use cases",
    eyebrow: "Use case",
    title: "Screen sharing without exposing sensitive data",
    seoTitle: "Hide Sensitive Data on Calls | Screen Privacy Blur",
    description:
      "Use Screen Privacy Blur before sales calls, investor updates, onboarding sessions, or live debugging where private information can appear unexpectedly.",
    sections: [
      {
        title: "Before the call",
        body:
          "Mark areas that often contain customer names, internal URLs, metrics, tokens, or private notes before you start presenting. Keep the product workflow visible while those details remain unreadable.",
      },
      {
        title: "During the call",
        body:
          "Keep the blur overlay visible while switching tabs or walking through a workflow, so an unexpected notification, customer record, or private sidebar is less likely to be exposed.",
      },
    ],
    bullets: ["Protect demos", "Hide private tabs", "Reduce recording cleanup", "Keep context visible without exposing details"],
  },
  {
    path: "/use-cases/google-meet/",
    group: "Use cases",
    eyebrow: "Use case",
    title: "Blur sensitive information in Google Meet",
    seoTitle: "Hide Sensitive Info in Google Meet | Screen Privacy Blur",
    description:
      "Blur dashboards, inboxes, internal tools, and private fields before sharing a Chrome tab in Google Meet.",
    sections: [
      {
        title: "Meet-ready setup",
        body:
          "Prepare overlays for the areas you share most often: sidebars, user records, notification panels, address bars, account menus, and internal metrics.",
      },
      {
        title: "Works with tab sharing",
        body:
          "Because blur runs in the browser, it is useful when presenting a Chrome tab in Meet or recording a meeting recap. Build the blur layout before joining, then keep the walkthrough moving.",
      },
    ],
    bullets: ["Useful for demos", "Useful for support calls", "Useful for team reviews", "Works with Chromium browsers"],
  },
  {
    path: "/use-cases/zoom/",
    group: "Use cases",
    eyebrow: "Use case",
    title: "Screen privacy for Zoom demos",
    seoTitle: "Protect Customer Data on Zoom | Screen Privacy Blur",
    description:
      "Cover sensitive browser fields before sharing a browser window or tab during Zoom calls, customer demos, and recordings.",
    sections: [
      {
        title: "Demo safer",
        body:
          "Blur predictable areas like account menus, customer tables, private notes, internal IDs, and billing details. You can explain the workflow without revealing a real customer record.",
      },
      {
        title: "Record cleaner walkthroughs",
        body:
          "When you record Zoom sessions, blur overlays reduce the amount of sensitive information that needs editing afterward and make a reusable product walkthrough easier to publish.",
      },
    ],
    bullets: ["Customer demos", "Internal reviews", "Training sessions", "Recorded walkthroughs"],
  },
  {
    path: "/use-cases/loom-recording/",
    group: "Use cases",
    eyebrow: "Use case",
    title: "Hide private details before Loom recordings",
    seoTitle: "Hide Private Details in Loom | Screen Privacy Blur",
    description:
      "Record product walkthroughs, bug reports, and async updates with fewer accidental leaks in browser-based workflows.",
    sections: [
      {
        title: "Before recording",
        body:
          "Add blur to names, account IDs, emails, API keys, or private roadmap notes that can appear during a walkthrough. This lets viewers follow your steps without exposing the value underneath.",
      },
      {
        title: "After recording",
        body:
          "A clean recording means less manual editing and fewer retakes when you need to share a link quickly with a customer, teammate, or support contact.",
      },
    ],
    bullets: ["Product walkthroughs", "Bug reports", "Async updates", "Founder demos"],
  },
  {
    path: "/use-cases/hide-api-keys/",
    group: "Use cases",
    eyebrow: "Use case",
    title: "Hide API keys during live debugging",
    seoTitle: "Hide API Keys in Live Debugging | Screen Privacy Blur",
    description:
      "Blur API keys, tokens, emails, and customer IDs before sharing docs, consoles, dashboards, or internal admin tools.",
    sections: [
      {
        title: "Protect secrets",
        body:
          "Use manual blur for known token areas and Smart Auto Blur Pro for common sensitive field patterns where automation can help. Revoke exposed credentials promptly if a secret was ever displayed.",
      },
      {
        title: "Keep the workflow visible",
        body:
          "The viewer can still follow your debugging steps while the specific key, token, email, or account field remains unreadable. That preserves technical context without publishing the secret.",
      },
    ],
    bullets: ["API keys", "Access tokens", "Emails", "Customer IDs"],
  },
  {
    path: "/alternatives/safe-screen-share/",
    group: "Alternatives",
    eyebrow: "Alternative",
    title: "Safe screen share alternative",
    seoTitle: "Safe Screen Share Alternative (Free Chrome Blur) | Screen Privacy Blur",
    description:
      "Looking for a Safe Screen Share alternative? Hide emails, chats, API keys, and balances locally in Chrome with free manual blur and 1-click Live Data Replacement.",
    sections: [
      {
        title: "Why choose Screen Privacy Blur",
        body:
          "It focuses on fast browser-based privacy controls instead of full video editing, desktop capture suites, or post-production workflows. Create an overlay, place it where you need it, and present.",
      },
      {
        title: "Best fit",
        body:
          "Use it when you want to keep presenting in Chrome while hiding predictable sensitive areas from calls and recordings. It is especially useful for live demos, support sessions, and internal walkthroughs.",
      },
    ],
    bullets: ["Chrome-first", "Local blur", "Quick setup", "Manual and Pro workflows"],
  },
  {
    path: "/alternatives/datablur/",
    group: "Alternatives",
    eyebrow: "Alternative",
    title: "DataBlur alternative for browser screen sharing",
    seoTitle: "DataBlur Alternative for Chrome | Screen Privacy Blur",
    description:
      "A Chrome-focused way to blur sensitive browser content before a demo, call, or recording without adding a post-production step.",
    sections: [
      {
        title: "Focused on live browser work",
        body:
          "Screen Privacy Blur is built around browser overlays and screen-sharing moments rather than broad data-redaction pipelines. The aim is to keep a live workflow understandable while specific private fields stay obscured.",
      },
      {
        title: "Privacy-first positioning",
        body:
          "The product emphasizes local processing and clear privacy explanations for teams that present sensitive browser-based tools to customers, colleagues, or public audiences.",
      },
    ],
    bullets: ["For demos", "For recordings", "For founders", "For remote teams"],
  },
  {
    path: "/alternatives/privacy-blu/",
    group: "Alternatives",
    eyebrow: "Alternative",
    title: "Privacy Blur alternative for Chrome",
    seoTitle: "Chrome Redaction Extension | Screen Privacy Blur",
    description:
      "Screen Privacy Blur helps founders, creators, and remote teams blur sensitive areas directly in Chrome before sharing their screen.",
    sections: [
      {
        title: "Simple by design",
        body:
          "Choose visible blur controls, local processing, and support pages that explain what data is and is not collected. The free manual overlay workflow is designed for fast preparation before a live share.",
      },
      {
        title: "Where it helps",
        body:
          "Use it for Google Meet, Zoom, Loom, customer demos, internal reviews, and live debugging sessions when a browser tab contains information that should not be recorded or shared.",
      },
    ],
    bullets: ["Browser overlays", "Local processing", "Clear permissions", "Free manual blur"],
  },
];

export const pageByPath = Object.fromEntries(
  seoPages.flatMap((page) => [
    [page.path, page],
    [page.path.slice(0, -1), page],
  ])
);
