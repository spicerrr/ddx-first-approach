import { scenarioVersion, stations } from "./scenario";
import type { Progress } from "./game";

const key = "ddx-first-approach-completed-v1";
const progressKey = "ddx-first-approach-progress-v2";

export function readCompletedStations() {
  try {
    const count = Number(localStorage.getItem(key));
    return Number.isInteger(count) && count >= 0 && count <= stations.length ? count : 0;
  } catch {
    return 0;
  }
}

export function saveCompletedStations(count: number) {
  try {
    if (count > 0) localStorage.setItem(key, String(count));
    else localStorage.removeItem(key);
  } catch {
    // The route still works during this visit when browser storage is unavailable.
  }
}

function isProgress(value: unknown): value is Progress {
  if (!value || typeof value !== "object") return false;
  const progress = value as Partial<Progress>;
  return ["ready", "playing", "lesson", "complete"].includes(progress.phase ?? "")
    && Number.isInteger(progress.stageIndex) && progress.stageIndex! >= 0 && progress.stageIndex! < stations.length
    && Boolean(progress.placements && typeof progress.placements === "object")
    && Boolean(progress.barbell && typeof progress.barbell === "object")
    && Boolean(progress.benchPositions && typeof progress.benchPositions === "object")
    && Array.isArray(progress.benchAdjustments)
    && Boolean(progress.inventoryInitial && typeof progress.inventoryInitial === "object");
}

function normalizeProgress(progress: Progress) {
  return { ...progress, orientationComplete: Boolean(progress.orientationComplete || progress.stageIndex > 0 || progress.phase !== "ready") };
}

export function readProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(progressKey) ?? "null") as {
      version?: number; scenarioVersion?: string; progress?: unknown;
    } | null;
    return saved?.version === 2 && saved.scenarioVersion === scenarioVersion && isProgress(saved.progress)
      ? normalizeProgress(saved.progress) : undefined;
  } catch {
    return undefined;
  }
}

export function saveProgress(progress: Progress) {
  try {
    localStorage.setItem(progressKey, JSON.stringify({ version: 2, scenarioVersion, progress }));
  } catch {
    // The current in-memory attempt remains playable when storage is unavailable.
  }
}

export function clearProgress() {
  try {
    localStorage.removeItem(progressKey);
  } catch {
    // Nothing else is required when storage is unavailable.
  }
}
