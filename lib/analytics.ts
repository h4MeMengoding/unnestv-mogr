// Anonymous usage statistics (PostHog, EU region). Off unless NEXT_PUBLIC_POSTHOG_KEY is set when the app is built.
//
// Never send text the user typed: names, titles, the names of saved templates, or file names made from them.
// The event list below is typed so that only these fields can go out.
import type { PostHog } from "posthog-js";

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
export const analyticsOn = Boolean(KEY);

/** `template` is always the built-in design's name, also for saved templates. */
type Render = { template: string; kind: "single" | "bulk"; clips: number; duration: number; fps: number; cpu_threads: number };

type Events = {
  template_opened: { template: string; source: "built-in" | "saved" | "history" };
  template_saved: { template: string; as: "new" | "update" };
  render_started: Render;
  render_finished: Render & { seconds: number; failed_clips: number };
  render_cancelled: Render & { seconds: number };
  render_failed: Render & { seconds: number; error: string };
  bulk_pasted: { template: string; rows: number };
  palette_picked: { template: string; palette: string };
  font_picked: { template: string; font: string };
};

let client: Promise<PostHog> | undefined;

/** Loads PostHog in the background. Page views and clicks on buttons and links are recorded from then on. */
export function startAnalytics() {
  if (!KEY) return;
  client ??= import("posthog-js").then(({ default: posthog }) => {
    posthog.init(KEY, {
      // through our own domain (rewrites in next.config.ts): the COEP header blocks other sites, and so do ad blockers
      api_host: "/u",
      ui_host: "https://eu.posthog.com",
      persistence: "localStorage", // a random visitor id, no cookies
      person_profiles: "identified_only", // nobody is ever identified
      capture_pageview: "history_change",
      // buttons and links only: their text is fixed, while inputs and cards hold the user's own text
      autocapture: { dom_event_allowlist: ["click"], css_selector_allowlist: ["button", "a"] },
      disable_session_recording: true,
      disable_surveys: true,
      disable_external_dependency_loading: true,
      advanced_disable_flags: true,
      enable_heatmaps: false,
      capture_dead_clicks: false,
      capture_performance: false,
      capture_exceptions: false,
    });
    return posthog;
  });
  client.catch(() => {}); // statistics must never get in the way of the app
}

export function track<E extends keyof Events>(event: E, properties: Events[E]) {
  client?.then((posthog) => posthog.capture(event, properties)).catch(() => {});
}
