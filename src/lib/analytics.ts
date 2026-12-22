import { trackWebEvent } from "@/data/webTelemetry.mjs";
import type { BillingInterval } from "@/lib/billing";

type InstallTarget = "chrome" | "macos";
export type InstallPlacement = "hero" | "navbar" | "pricing" | "comparison_table" | "footer" | "cta" | "mac_section" | "growth_page";

type InstallClickPayload = {
  target: InstallTarget;
  placement: InstallPlacement;
  targetUrl: string;
};

type CheckoutEventPayload = {
  billingInterval: BillingInterval;
  paywallFeature: string;
  transactionId?: string;
};

type Gtag = (
  command: "event",
  eventName: "install_chrome_click" | "download_macos_click" | "begin_checkout" | "purchase",
  params: Record<string, unknown>,
) => void;

declare global {
  interface Window {
    gtag?: Gtag;
  }
}

const eventByTarget: Record<InstallTarget, "install_chrome_click" | "download_macos_click"> = {
  chrome: "install_chrome_click",
  macos: "download_macos_click",
};

const platformByTarget: Record<InstallTarget, string> = {
  chrome: "chrome",
  macos: "macos",
};

const planMetaByInterval: Record<BillingInterval, { id: string; name: string; price: number }> = {
  month: { id: "pro_monthly", name: "Smart Auto Blur Pro (Monthly)", price: 5 },
  year: { id: "pro_yearly", name: "Smart Auto Blur Pro (Yearly)", price: 48 },
  lifetime: { id: "pro_lifetime", name: "Smart Auto Blur Pro (Lifetime)", price: 59 },
};

export const trackInstallClick = ({ target, placement, targetUrl }: InstallClickPayload) => {
  window.gtag?.("event", eventByTarget[target], {
    event_category: "install",
    event_label: placement,
    placement,
    platform: platformByTarget[target],
    target_url: targetUrl,
    transport_type: "beacon",
  });
  trackWebEvent("install_cta_clicked", { target, placement });
};

export const trackBeginCheckout = ({ billingInterval, paywallFeature }: CheckoutEventPayload) => {
  const plan = planMetaByInterval[billingInterval] ?? planMetaByInterval.year;
  const gtag = window.gtag;
  if (!gtag) return Promise.resolve();

  // Start checkout in parallel. Blocked or stalled analytics must never prevent payment.
  return new Promise<void>((resolve) => {
    let observer: PerformanceObserver | undefined;
    let timeout: number;
    const finish = () => {
      observer?.disconnect();
      observer = undefined;
      window.clearTimeout(timeout);
      resolve();
    };
    timeout = window.setTimeout(finish, 1500);
    // A callback only confirms processing. GA4 can still hold a non-key event
    // in its batch for five seconds. Release early when the request completes.
    if (window.PerformanceObserver?.supportedEntryTypes?.includes("resource")) {
      try {
        observer = new window.PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.name.includes("/g/collect")) continue;
            const url = new URL(entry.name);
            if (url.searchParams.get("en") === "begin_checkout" &&
                url.searchParams.get("tid") === "G-PE695ZZE0F") {
              finish();
              return;
            }
          }
        });
        observer.observe({ entryTypes: ["resource"] });
      } catch {
        observer = undefined;
      }
    }
    try {
      gtag("event", "begin_checkout", {
        currency: "USD",
        value: plan.price,
        billing_interval: billingInterval,
        paywall_feature: paywallFeature,
        items: [
          {
            item_id: plan.id,
            item_name: plan.name,
            price: plan.price,
            quantity: 1,
          },
        ],
        transport_type: "beacon",
        event_callback: () => {
          if (!observer) return finish();
          window.clearTimeout(timeout);
          timeout = window.setTimeout(finish, 5500);
        },
      });
    } catch {
      finish();
    }
  });
};

export const trackPurchase = ({ billingInterval, paywallFeature, transactionId }: CheckoutEventPayload) => {
  const plan = planMetaByInterval[billingInterval] ?? planMetaByInterval.year;
  window.gtag?.("event", "purchase", {
    transaction_id: transactionId || `${plan.id}_${Date.now()}`,
    currency: "USD",
    value: plan.price,
    billing_interval: billingInterval,
    paywall_feature: paywallFeature,
    items: [
      {
        item_id: plan.id,
        item_name: plan.name,
        price: plan.price,
        quantity: 1,
      },
    ],
    transport_type: "beacon",
  });
};
