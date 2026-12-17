import { scenarioVersion, type StationId } from "./scenario";
import type { HintLevel } from "./hints";
import { emitGameEvent } from "./host-bridge";
import { buildId } from "./build";

type TrainingSource = "club" | "finish";

export type AnalyticsEvent =
  | { eventType: "first_approach_exposed" | "first_approach_started" | "first_approach_completed" | "first_approach_skipped" }
  | { eventType: "first_approach_stage_started" | "first_approach_stage_completed"; stage: StationId }
  | { eventType: "first_approach_hint_requested" | "first_approach_demo_opened"; stage: StationId; concept: string }
  | { eventType: "first_approach_hint_level_reached"; stage: StationId; concept: string; hintLevel: Exclude<HintLevel, 0> }
  | { eventType: "training_cta_clicked"; source: TrainingSource; training: "intro" | "smart-start" };

export type AnalyticsRecord = AnalyticsEvent & {
  schemaVersion: "2";
  scenarioVersion: string;
  occurredAt: string;
};

const records: AnalyticsRecord[] = [];
let feedback: { confidence?: number; friction?: string } = {};

export function track(event: AnalyticsEvent) {
  const detail: AnalyticsRecord = { ...event, schemaVersion: "2", scenarioVersion, occurredAt: new Date().toISOString() };
  records.push(detail);
  window.dispatchEvent(new CustomEvent("first-approach-analytics", { detail }));
  emitGameEvent("analytics", { event: detail });
}

export function recordPlaytestFeedback(next: { confidence?: number; friction?: string }) {
  feedback = { ...feedback, ...next };
}

export function analyticsReport() {
  const started = records.find(({ eventType }) => eventType === "first_approach_started")?.occurredAt;
  const completed = [...records].reverse().find(({ eventType }) => eventType === "first_approach_completed")?.occurredAt;
  return {
    format: "ddx-first-approach-playtest",
    version: 1,
    exportedAt: new Date().toISOString(),
    anonymous: true,
    buildId,
    scenarioVersion,
    summary: {
      started: Boolean(started),
      completed: Boolean(completed),
      durationSeconds: started && completed ? Math.max(0, Math.round((Date.parse(completed) - Date.parse(started)) / 1000)) : null,
      hints: records.filter(({ eventType }) => eventType === "first_approach_hint_requested").length,
      demos: records.filter(({ eventType }) => eventType === "first_approach_demo_opened").length,
    },
    feedback,
    events: records,
  };
}

export function downloadAnalyticsReport() {
  const blob = new Blob([JSON.stringify(analyticsReport(), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `first-approach-playtest-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}
