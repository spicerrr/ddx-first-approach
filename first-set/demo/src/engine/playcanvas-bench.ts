import {
  AnimComponentSystem,
  AnimationHandler,
  AppBase,
  AppOptions,
  CameraComponentSystem,
  Color,
  ContainerHandler,
  Entity,
  GAMMA_SRGB,
  LightComponentSystem,
  MaterialHandler,
  Mouse,
  PROJECTION_ORTHOGRAPHIC,
  RenderComponentSystem,
  RenderHandler,
  TONEMAP_ACES,
  TextureHandler,
  TouchDevice,
  Vec3,
  WebglGraphicsDevice,
  math,
  type AnimComponentLayer,
  type Asset,
  type ContainerResource,
  type GraphNode,
} from "playcanvas";
import { benchNotches, type BenchNotch, type BenchPart } from "./scenario";
import { benchModelUrl } from "../ui/bench-resource";

export const benchClips = ["RaiseBackrest", "RaiseSeat", "PullBackrestPin", "ReleaseSeatLatch"] as const;
export type BenchClip = typeof benchClips[number];
export type BenchPose = Record<BenchClip, number>;
export type BenchControl = "latch" | "cushion";

export type BenchRuntimeProps = {
  pose: BenchPose;
  part: BenchPart;
  target?: BenchNotch;
  paused: boolean;
};

type Point = { x: number; y: number };
type Marker = (control: BenchControl) => HTMLButtonElement | null;
type Status = (status: "ready" | "failed") => void;

const controlsByPart = {
  backrest: {
    latch: { target: "BackrestPinTarget", clip: "PullBackrestPin" },
    cushion: { target: "BackrestCushionTarget", clip: "RaiseBackrest" },
  },
  seat: {
    latch: { target: "SeatLatchTarget", clip: "ReleaseSeatLatch" },
    cushion: { target: "SeatCushionTarget", clip: "RaiseSeat" },
  },
} as const;

const requiredTargets = ["BackrestPinTarget", "SeatLatchTarget", "BackrestCushionTarget", "SeatCushionTarget"] as const;
const lastNotch = benchNotches.length - 1;

/**
 * PlayCanvas owns the GLB scene graph, animation layers, camera and render loop.
 * React only supplies the accessible controls that are positioned over the engine canvas.
 */
export function createPlayCanvasBenchViewer(
  host: HTMLDivElement,
  marker: Marker,
  props: () => BenchRuntimeProps,
  setStatus: Status,
) {
  const canvas = document.createElement("canvas");
  canvas.dataset.engine = "playcanvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.touchAction = "none";
  host.append(canvas);

  const graphicsDevice = new WebglGraphicsDevice(canvas, {
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: false,
    powerPreference: "high-performance",
  });
  const options = new AppOptions();
  options.graphicsDevice = graphicsDevice;
  options.mouse = new Mouse(canvas);
  options.touch = new TouchDevice(canvas);
  options.devtools = import.meta.env.DEV;
  options.componentSystems = [AnimComponentSystem, RenderComponentSystem, CameraComponentSystem, LightComponentSystem];
  options.resourceHandlers = [RenderHandler, AnimationHandler, MaterialHandler, TextureHandler, ContainerHandler];
  const app = new AppBase(canvas);
  app.init(options);
  // The bench is a versioned local asset. Retrying a missing/corrupt build file only
  // delays the accessible 2D fallback, so surface the first failure immediately.
  app.loader.disableRetry();
  app.graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio || 1, 1.6);
  app.scene.exposure = 1.18;

  const camera = new Entity("BenchCamera", app);
  camera.addComponent("camera", {
    clearColor: new Color(0, 0, 0, 0),
    projection: PROJECTION_ORTHOGRAPHIC,
    nearClip: .05,
    farClip: 30,
  });
  camera.camera!.gammaCorrection = GAMMA_SRGB;
  camera.camera!.toneMapping = TONEMAP_ACES;
  app.root.addChild(camera);

  const ambient = new Entity("AmbientLight", app);
  ambient.addComponent("light", { type: "directional", color: new Color(.64, .72, .78), intensity: 1.2, castShadows: false });
  ambient.setEulerAngles(48, -142, 0);
  app.root.addChild(ambient);

  const key = new Entity("KeyLight", app);
  key.addComponent("light", { type: "directional", color: new Color(1, .95, .86), intensity: 2.35, castShadows: false });
  key.setEulerAngles(58, 28, 0);
  app.root.addChild(key);

  const rim = new Entity("RimLight", app);
  rim.addComponent("light", { type: "directional", color: new Color(.70, .82, 1), intensity: 1.4, castShadows: false });
  rim.setEulerAngles(35, -128, 0);
  app.root.addChild(rim);

  const target = new Vec3();
  let baseOrtho = 1;
  let zoom = 1;
  let yaw = 0;
  let pitch = 0;
  let distance = 2.8;
  let orbitEnabled = true;
  let pointer: { id: number; x: number; y: number } | undefined;
  let width = 1;
  let height = 1;
  let closed = false;
  let model: Entity | undefined;
  let modelAsset: Asset<"container"> | undefined;
  let focus = props().part;
  let preview: Partial<BenchPose> = {};
  let displayed: BenchPose = { ...props().pose };
  const layers = new Map<BenchClip, AnimComponentLayer>();
  const targets = new Map<string, GraphNode>();
  const directions: Record<BenchControl, Point> = { latch: { x: 1, y: 0 }, cushion: { x: 0, y: -1 } };
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function requestRender() {
    app.renderNextFrame = true;
  }

  function applyCamera() {
    const cp = Math.cos(pitch);
    camera.setPosition(
      target.x + Math.sin(yaw) * cp * distance,
      target.y + Math.sin(pitch) * distance,
      target.z + Math.cos(yaw) * cp * distance,
    );
    camera.lookAt(target);
    if (camera.camera) camera.camera.orthoHeight = baseOrtho * zoom;
    requestRender();
  }

  function resetView() {
    if (props().part === "seat") {
      target.set(.04, .40, 0);
      const offset = new Vec3(1.20, .52, 2.04);
      yaw = Math.atan2(offset.x, offset.z);
      pitch = Math.atan2(offset.y, Math.hypot(offset.x, offset.z));
      distance = offset.length();
    } else {
      target.set(-.03, .40, 0);
      const offset = new Vec3(-.52, 1.02, 2.45);
      yaw = Math.atan2(offset.x, offset.z);
      pitch = Math.atan2(offset.y, Math.hypot(offset.x, offset.z));
      distance = offset.length();
    }
    zoom = 1;
    applyCamera();
  }

  function resize() {
    width = Math.max(1, host.clientWidth);
    height = Math.max(1, host.clientHeight);
    const aspect = width / height;
    const viewWidth = Math.max(1.65, aspect * 1.04);
    baseOrtho = viewWidth / aspect / 2;
    app.resizeCanvas(width, height);
    applyCamera();
  }

  function updateMarkers() {
    if (!model || !camera.camera) return;
    const current = controlsByPart[props().part];
    let latchPoint: Point | undefined;
    for (const kind of ["latch", "cushion"] as const) {
      const button = marker(kind);
      const node = targets.get(current[kind].target);
      if (!button || !node) continue;
      const point = camera.camera.worldToScreen(node.getPosition(), undefined, width, height);
      let x = math.clamp(point.x, 23, width - 23);
      let y = math.clamp(point.y, 23, height - 23);
      if (kind === "latch") latchPoint = { x, y };
      if (latchPoint && kind === "cushion" && Math.hypot(x - latchPoint.x, y - latchPoint.y) < 52) {
        y = Math.max(23, latchPoint.y - 54);
      }
      button.style.visibility = "visible";
      button.style.left = `${x}px`;
      button.style.top = `${y}px`;
      const direction = directions[kind];
      button.style.setProperty("--gesture-angle", `${Math.atan2(direction.y, direction.x)}rad`);
    }
  }

  function applyPose(dt: number) {
    if (!model) return;
    let moving = false;
    const current = props();
    for (const clip of benchClips) {
      const wanted = preview[clip] ?? current.pose[clip];
      if (preview[clip] !== undefined || reducedMotion.matches || Math.abs(wanted - displayed[clip]) < .004) {
        displayed[clip] = wanted;
      } else {
        displayed[clip] += (wanted - displayed[clip]) * (1 - Math.exp(-Math.min(dt, .034) / .052));
        moving = true;
      }
      const layer = layers.get(clip);
      if (layer && layer.activeStateDuration > 0) layer.activeStateCurrentTime = displayed[clip] * layer.activeStateDuration;
    }
    if (moving) requestRender();
  }

  function fail(reason?: unknown) {
    if (closed) return;
    const message = reason instanceof Error ? reason.message : typeof reason === "string" ? reason : "unknown engine error";
    host.dataset.engineError = message;
    console.error("[PlayCanvas bench]", reason ?? message);
    setStatus("failed");
  }

  canvas.addEventListener("webglcontextlost", fail);
  canvas.addEventListener("pointerdown", (event) => {
    if (!orbitEnabled || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!pointer || pointer.id !== event.pointerId || !orbitEnabled) return;
    yaw -= (event.clientX - pointer.x) * .007;
    pitch = math.clamp(pitch + (event.clientY - pointer.y) * .006, .26, Math.PI * .53);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    applyCamera();
  });
  const stopOrbit = (event: PointerEvent) => {
    if (pointer?.id === event.pointerId) pointer = undefined;
  };
  canvas.addEventListener("pointerup", stopOrbit);
  canvas.addEventListener("pointercancel", stopOrbit);
  canvas.addEventListener("wheel", (event) => {
    if (!orbitEnabled) return;
    event.preventDefault();
    zoom = math.clamp(zoom + Math.sign(event.deltaY) * .09, .76, 2.25);
    applyCamera();
  }, { passive: false });

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  const visibility = () => {
    app.autoRender = !document.hidden;
    if (!document.hidden) requestRender();
  };
  document.addEventListener("visibilitychange", visibility);
  app.on("update", applyPose);
  app.on("prerender", updateMarkers);
  app.start();
  resetView();
  resize();

  const loadTimer = window.setTimeout(() => fail("bench asset timeout"), 3_000);
  app.assets.loadFromUrl(benchModelUrl, "container", (error, asset) => {
    window.clearTimeout(loadTimer);
    if (error || !asset || closed) {
      if (!closed) fail(error ?? "bench asset missing");
      return;
    }
    modelAsset = asset;
    const resource = asset.resource as ContainerResource;
    model = resource.instantiateRenderEntity({ castShadows: false, receiveShadows: false });
    model.name = "AdjustableBench";
    app.root.addChild(model);

    for (const name of requiredTargets) {
      const node = model.findByName(name);
      if (node) targets.set(name, node);
    }
    if (targets.size !== requiredTargets.length) {
      fail("bench target nodes missing");
      return;
    }

    model.addComponent("anim", { activate: true, rootBone: model });
    for (const [index, clip] of benchClips.entries()) {
      // gltfpack keeps the authored clip name on AnimTrack but gives the wrapper
      // Asset a generated path such as bench.glb/animation/0.
      const animation = resource.animations.find((item) => item.resource?.name === clip);
      if (!animation?.resource || !model.anim) continue;
      if (index === 0) {
        model.anim.addAnimationState(clip, animation.resource, 1, false);
      } else {
        const layer = model.anim.addLayer(clip);
        layer?.assignAnimation(clip, animation.resource, 1, false);
      }
      const layer = index === 0 ? model.anim.baseLayer : model.anim.findLayer(clip);
      if (layer) {
        layer.transition(clip, 0);
        layer.pause();
        layers.set(clip, layer);
      }
    }
    if (layers.size !== benchClips.length) {
      fail("bench animation layers missing");
      return;
    }
    displayed = { ...props().pose };
    setStatus("ready");
    requestRender();
  });

  return {
    sync() {
      if (focus !== props().part) {
        focus = props().part;
        resetView();
      }
      requestRender();
    },
    resetView,
    orbit(enabled: boolean) {
      orbitEnabled = enabled;
      if (!enabled) pointer = undefined;
    },
    direction: (control: BenchControl) => directions[control],
    preview(pose: Partial<BenchPose> = {}) {
      preview = pose;
      requestRender();
    },
    dispose() {
      closed = true;
      window.clearTimeout(loadTimer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      canvas.removeEventListener("webglcontextlost", fail);
      model?.destroy();
      modelAsset?.unload();
      app.destroy();
      canvas.remove();
    },
  };
}
