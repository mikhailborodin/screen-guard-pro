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
    const timeout = window.setTimeout(resolve, 1500);
    const finish = () => {
      window.clearTimeout(timeout);
      resolve();
    };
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
        event_callback: finish,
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
