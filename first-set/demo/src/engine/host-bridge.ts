export const hostContractVersion = "1.0" as const;
export const hostChannel = "ddx.first-approach" as const;

export type HostCommand = {
  channel: typeof hostChannel;
  version: typeof hostContractVersion;
  direction: "host-to-game";
  id: string;
  type: "start" | "pause" | "resume" | "close" | "reset";
};

export type GameEvent = {
  channel: typeof hostChannel;
  version: typeof hostContractVersion;
  direction: "game-to-host";
  id: string;
  occurredAt: string;
  type: "ready" | "started" | "paused" | "resumed" | "progress" | "completed" | "closed" | "error" | "analytics" | "request-training";
  payload?: Record<string, unknown>;
};

const handled = new Set<string>();
let sequence = 0;

function command(value: unknown): value is HostCommand {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<HostCommand>;
  return item.channel === hostChannel && item.version === hostContractVersion && item.direction === "host-to-game"
    && typeof item.id === "string" && ["start", "pause", "resume", "close", "reset"].includes(item.type ?? "");
}

/** Delivers commands once even when a native bridge retries a message. */
export function subscribeHostCommands(receive: (value: HostCommand) => void) {
  const listener = (event: MessageEvent) => {
    if (!command(event.data) || handled.has(event.data.id)) return;
    handled.add(event.data.id);
    if (handled.size > 128) handled.delete(handled.values().next().value!);
    receive(event.data);
  };
  window.addEventListener("message", listener);
  return () => window.removeEventListener("message", listener);
}

/**
 * The browser demo emits a local CustomEvent and, when embedded, a postMessage.
 * A native iOS/Android adapter can map the same envelope to its supported JS bridge.
 */
export function emitGameEvent(type: GameEvent["type"], payload?: GameEvent["payload"]) {
  const event: GameEvent = {
    channel: hostChannel,
    version: hostContractVersion,
    direction: "game-to-host",
    id: `game-${Date.now()}-${++sequence}`,
    occurredAt: new Date().toISOString(),
    type,
    payload,
  };
  window.dispatchEvent(new CustomEvent("first-approach-host-event", { detail: event }));
  if (window.parent !== window) window.parent.postMessage(event, "*");
  return event;
}
