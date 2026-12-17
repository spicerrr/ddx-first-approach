import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { benchNotches, type BenchNotch, type BenchPart } from "../engine/scenario";
import {
  createPlayCanvasBenchViewer,
  type BenchClip,
  type BenchControl,
  type BenchPose,
} from "../engine/playcanvas-bench";
import { asset, Icon } from "./graphics";
import type { InputMode } from "./input-mode";

export type { BenchClip, BenchPose } from "../engine/playcanvas-bench";

type Control = BenchControl;
type Props = {
  pose: BenchPose;
  part: BenchPart;
  notch: BenchNotch;
  target?: BenchNotch;
  paused: boolean;
  inputMode: InputMode;
  highlightLatch?: boolean;
  onLockedAttempt: () => void;
  onManipulate?: () => void;
  onAdjust: (notch: BenchNotch) => void;
};
type Point = { x: number; y: number };

const controlsByPart = {
  backrest: {
    latch: { label: "Отвести и удерживать штифт", clip: "PullBackrestPin" },
    cushion: { label: "Регулировать спинку", clip: "RaiseBackrest" },
  },
  seat: {
    latch: { label: "Отвести и удерживать П-образный рычаг", clip: "ReleaseSeatLatch" },
    cushion: { label: "Регулировать сиденье", clip: "RaiseSeat" },
  },
} as const satisfies Record<BenchPart, Record<Control, { label: string; clip: BenchClip }>>;

type Drag = {
  id: number; origin: Point; direction: Point; from: number; extent: number;
  blocked?: boolean; attempted?: boolean; liftOrigin?: Point;
};
type Manipulation = {
  latch: Drag | null;
  cushion: Drag | null;
  pull: number;
  angle?: number;
  keyboard: boolean;
};

function idle(): Manipulation {
  return { latch: null, cushion: null, pull: 0, keyboard: false };
}

const lastNotch = benchNotches.length - 1;

export default function BenchView(props: Props) {
  const modelRoot = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const latch = useRef<HTMLButtonElement>(null);
  const cushion = useRef<HTMLButtonElement>(null);
  const latest = useRef(props);
  const viewer = useRef<ReturnType<typeof createPlayCanvasBenchViewer> | null>(null);
  const manipulation = useRef(idle());
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [sketchAngle, setSketchAngle] = useState<number>();
  const [unlocked, setUnlocked] = useState(false);
  const [aligned, setAligned] = useState(false);
  const exercise = controlsByPart[props.part];

  useEffect(() => {
    if (!surface.current) return;
    setStatus("loading");
    let instance: ReturnType<typeof createPlayCanvasBenchViewer>;
    try {
      instance = createPlayCanvasBenchViewer(surface.current, (control) => control === "latch" ? latch.current : cushion.current,
        () => latest.current, setStatus);
      viewer.current = instance;
    } catch (error) {
      surface.current.dataset.engineError = error instanceof Error ? error.message : String(error);
      console.error("[PlayCanvas bench]", error);
      setStatus("failed");
      return;
    }
    return () => {
      instance.dispose();
      viewer.current = null;
    };
  }, [loadAttempt]);

  useEffect(() => {
    latest.current = props;
    viewer.current?.sync();
  }, [props, status]);

  useEffect(() => {
    function cancel() {
      manipulation.current = idle();
      viewer.current?.orbit(true);
      viewer.current?.preview();
      setUnlocked(false);
      setAligned(false);
      setSketchAngle(undefined);
    }
    cancel();
    window.addEventListener("blur", cancel);
    return () => window.removeEventListener("blur", cancel);
  }, [props.part, props.paused]);

  useEffect(() => {
    if (latest.current.inputMode !== "touch" && !props.paused && status !== "loading") {
      modelRoot.current?.focus({ preventScroll: true });
    }
  }, [props.part, props.paused, status]);

  function updatePreview() {
    const active = manipulation.current;
    viewer.current?.preview({ [exercise.latch.clip]: active.pull, [exercise.cushion.clip]: active.angle });
    setUnlocked(active.pull >= .78);
    const notch = active.angle === undefined ? undefined : benchNotches[Math.round(active.angle * lastNotch)];
    setAligned(notch !== undefined && notch === props.target);
    if (status === "failed") setSketchAngle(active.angle);
  }

  function relock(commit: boolean) {
    const active = manipulation.current;
    manipulation.current = idle();
    viewer.current?.orbit(true);
    viewer.current?.preview();
    setUnlocked(false);
    setAligned(false);
    setSketchAngle(undefined);
    if (commit && active.pull >= .78 && active.angle !== undefined) {
      props.onAdjust(benchNotches[Math.round(active.angle * lastNotch)]);
    }
  }

  function startDrag(event: PointerEvent<HTMLElement>, control: Control) {
    if (status === "loading" || props.paused || event.button !== 0) return;
    const active = manipulation.current;
    if (active[control] || (control === "latch" && (active.keyboard || active.cushion))) return;
    props.onManipulate?.();
    viewer.current?.orbit(false);
    const button = event.currentTarget;
    button.setPointerCapture(event.pointerId);
    const scale = button.getBoundingClientRect().width / button.offsetWidth;
    active[control] = {
      id: event.pointerId,
      origin: { x: event.clientX, y: event.clientY },
      direction: viewer.current?.direction(control) ?? (control === "latch" ? { x: 1, y: 0 } : { x: 0, y: -1 }),
      from: control === "latch" ? 0 : active.angle ?? props.notch / lastNotch,
      extent: (control === "latch" ? 27 : 87) * scale,
      blocked: control === "cushion" && active.pull < .78,
    };
  }

  function updateDrag(event: PointerEvent<HTMLElement>, control: Control) {
    const active = manipulation.current;
    const drag = active[control];
    if (!drag || drag.id !== event.pointerId) return;
    if (drag.blocked) {
      if (!drag.attempted && Math.hypot(event.clientX - drag.origin.x, event.clientY - drag.origin.y) >= 7) {
        drag.attempted = true;
        props.onLockedAttempt();
      }
      return;
    }
    if (control === "latch" && drag.liftOrigin) {
      const direction = viewer.current?.direction("cushion") ?? { x: 0, y: -1 };
      const travel = (event.clientX - drag.liftOrigin.x) * direction.x + (event.clientY - drag.liftOrigin.y) * direction.y;
      active.angle = Math.max(0, Math.min(1, props.notch / lastNotch + travel / (drag.extent * 87 / 27)));
      updatePreview();
      return;
    }
    const distance = (event.clientX - drag.origin.x) * drag.direction.x
      + (event.clientY - drag.origin.y) * drag.direction.y;
    const value = Math.max(0, Math.min(1, drag.from + distance / drag.extent));
    if (control === "latch") {
      if (active.pull < .78) {
        active.pull = value >= .78 ? 1 : value;
        if (active.pull === 1 && event.pointerType === "mouse") drag.liftOrigin = { x: event.clientX, y: event.clientY };
      }
    } else {
      active.angle = value;
    }
    updatePreview();
  }

  function finishDrag(event: PointerEvent<HTMLElement>, control: Control, cancelled: boolean) {
    const active = manipulation.current;
    const drag = active[control];
    if (!drag || drag.id !== event.pointerId) return;
    active[control] = null;
    if (control === "latch") {
      relock(!cancelled);
    } else if (drag.blocked) {
      if (!active.latch && !active.keyboard) viewer.current?.orbit(true);
    } else if (cancelled) {
      active.angle = drag.from;
      updatePreview();
    }
  }

  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (props.paused || status === "loading") return;
    if (event.target instanceof HTMLButtonElement && !event.target.hasAttribute("data-bench-control")) return;
    const active = manipulation.current;
    if (event.code === "Space") {
      event.preventDefault();
      if (!event.repeat) props.onManipulate?.();
      if (!active.latch) {
        viewer.current?.orbit(false);
        active.keyboard = true;
        active.pull = 1;
        updatePreview();
      }
      return;
    }
    const up = event.key === "ArrowUp" || event.key === "ArrowRight";
    const down = event.key === "ArrowDown" || event.key === "ArrowLeft";
    if (!up && !down) return;
    event.preventDefault();
    if (!event.repeat) props.onManipulate?.();
    if (active.pull < .78) {
      if (!event.repeat) props.onLockedAttempt();
      return;
    }
    const step = Math.round((active.angle ?? props.notch / lastNotch) * lastNotch);
    active.angle = Math.max(0, Math.min(lastNotch, step + (up ? 1 : -1))) / lastNotch;
    updatePreview();
  }

  return (
    <div ref={modelRoot} className="bench-view" data-model={status}
      data-unlocked={unlocked || undefined} data-aligned={aligned || undefined}
      tabIndex={0} aria-label={status === "failed" ? "Схема скамьи" : "Трёхмерная скамья"}
      aria-describedby={props.paused ? undefined : "bench-operation"}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) startDrag(event, "cushion");
      }}
      onPointerMove={(event) => {
        if (event.target === event.currentTarget) updateDrag(event, "cushion");
      }}
      onPointerUp={(event) => finishDrag(event, "cushion", false)}
      onPointerCancel={(event) => finishDrag(event, "cushion", true)}
      onLostPointerCapture={(event) => finishDrag(event, "cushion", true)}
      onKeyDown={keyDown} onKeyUp={(event) => {
        if (event.code === "Space" && manipulation.current.keyboard) {
          event.preventDefault();
          relock(true);
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget) && manipulation.current.keyboard) relock(false);
      }}>
      <img className="bench-environment" src={asset("station-bench-backdrop")} alt="" aria-hidden="true" />
      <div className="bench-canvas" ref={surface} hidden={status === "failed"} />
      {status === "loading" && <p className="bench-status" role="status">Загружается 3D-модель…</p>}
      {status === "failed" && <>
        <BenchSketch part={props.part} pose={props.pose} angle={sketchAngle} target={props.paused ? undefined : props.target} />
        <div className="bench-failure">
          <p role="status">3D-модель не загрузилась. Регулировка доступна на схеме.</p>
          <button type="button" className="button quiet" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>Повторить 3D</button>
        </div>
      </>}
      {status === "ready" && (
        <button type="button" className="bench-camera-button" aria-label="Вернуть исходный ракурс"
          title="Вернуть исходный ракурс" onClick={() => viewer.current?.resetView()}><span><Icon name="rotate" size={16} /></span></button>
      )}
      {status !== "loading" && !props.paused && (["latch", "cushion"] as const).map((control) => (
        <button type="button" className="bench-marker" data-bench-control={control}
          data-active={unlocked || undefined}
          data-hotspot={control === "latch" && props.highlightLatch || undefined}
          key={control} ref={control === "latch" ? latch : cushion} tabIndex={-1}
          aria-label={exercise[control].label}
          onPointerDown={(event) => startDrag(event, control)}
          onPointerMove={(event) => updateDrag(event, control)}
          onPointerUp={(event) => finishDrag(event, control, false)}
          onPointerCancel={(event) => finishDrag(event, control, true)}
          onLostPointerCapture={(event) => finishDrag(event, control, true)}>
          <span className="bench-marker-icon">
            <Icon name={control === "latch" ? unlocked ? "unlock" : "lock" : unlocked ? "arrow" : "touch"} size={17} />
          </span>
          <span className="bench-marker-caption">{control === "latch" ? "Фиксатор" : props.part === "backrest" ? "Спинка" : "Сиденье"}</span>
        </button>
      ))}
    </div>
  );
}

function BenchSketch({ part, pose, angle, target }: { part: BenchPart; pose: BenchPose; angle?: number; target?: BenchNotch }) {
  const backrest = part === "backrest" ? angle ?? pose.RaiseBackrest : pose.RaiseBackrest;
  const seat = part === "seat" ? angle ?? pose.RaiseSeat : pose.RaiseSeat;
  return (
    <div className="bench-sketch" aria-hidden="true" style={{
      "--backrest": 42 * backrest + "deg", "--seat": -20 * seat + "deg",
      "--sketch-goal": target === undefined ? undefined : target / lastNotch * (part === "backrest" ? 42 : -20) + "deg",
    } as CSSProperties}>
      <span className="bench-sketch-base" />
      <span className="bench-sketch-support" data-side="left" />
      <span className="bench-sketch-support" data-side="right" />
      {target !== undefined && <span className="bench-sketch-pad sketch-goal" data-part={part} />}
      <span className="bench-sketch-pad" data-part="backrest" />
      <span className="bench-sketch-pad" data-part="seat" />
      <span className="bench-sketch-pin" />
    </div>
  );
}
