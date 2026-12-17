import {
  AppBase,
  AppOptions,
  CameraComponentSystem,
  Color,
  ELEMENTTYPE_IMAGE,
  ElementComponentSystem,
  ElementInput,
  Entity,
  FITMODE_COVER,
  LAYERID_UI,
  Mouse,
  FILLMODE_NONE,
  SCALEMODE_BLEND,
  ScreenComponentSystem,
  TextureHandler,
  TouchDevice,
  Vec2,
  Vec4,
  WebglGraphicsDevice,
  math,
  type Asset,
  type ElementComponent,
  type Texture,
  type Vec3,
} from "playcanvas";

export type SpatialEngineItem = {
  id: string;
  src: string;
  x: number;
  y: number;
  size: number;
  angle?: number;
  anchor?: readonly [number, number];
  layer?: number;
  stationary?: boolean;
  fitted?: boolean;
  outermostId?: string;
  spriteFrames?: number;
  spriteDurationMs?: number;
};

export type SpatialEngineTarget = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  kind?: string;
};

export type SpatialEngineDecor = {
  id: string;
  src: string;
  x: number;
  y: number;
  width: number;
  height?: number;
  angle?: number;
  anchor?: readonly [number, number];
  layer?: number;
  opacity?: number;
  fit?: "cover" | "stretch";
};

export type SpatialEngineScene = {
  backdrop?: string;
  backdropOpacity?: number;
  items: readonly SpatialEngineItem[];
  targets: readonly SpatialEngineTarget[];
  decor?: readonly SpatialEngineDecor[];
  selected?: string;
  highlight?: string;
  tapToPlace?: boolean;
  verified?: boolean;
};

type Drop = (item: string, target: string) => boolean;
type Select = (item?: string) => void;

type Callbacks = {
  onDrop: Drop;
  onPick: (item: string) => void;
  onSelect: Select;
  onTarget: (target: string) => void;
  onReady: () => void;
  onError: (reason: unknown) => void;
};

type TextureRecord = { asset: Asset<"texture">; texture: Texture };
type ItemNode = {
  entity: Entity;
  shadow: Entity;
  glow: Entity;
  source?: string;
  item: SpatialEngineItem;
  origin: Vec3;
  moved: boolean;
};
type TargetNode = { entity: Entity; target: SpatialEngineTarget };
type DecorNode = { entity: Entity; source?: string; decor: SpatialEngineDecor };
type Motion = { entity: Entity; from: Vec3; to: Vec3; started: number; duration: number };
type SpriteMotion = { node: ItemNode; started: number; duration: number; frames: number };

const DESIGN_SIZE = 1000;

/**
 * Native PlayCanvas runtime for all 2D spatial stations.
 *
 * The React layer provides domain state and accessible keyboard proxies only. Images, picking,
 * drag transforms, target hit testing, easing and the render lifecycle live in PlayCanvas.
 */
export function createPlayCanvasSpatialRuntime(host: HTMLDivElement, callbacks: Callbacks) {
  const canvas = document.createElement("canvas");
  canvas.className = "playcanvas-spatial-canvas";
  canvas.dataset.engine = "playcanvas-spatial";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.touchAction = "none";
  host.prepend(canvas);
  host.dataset.engineStatus = "loading";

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
  options.elementInput = new ElementInput(canvas, { useMouse: true, useTouch: true, useXr: false });
  options.componentSystems = [CameraComponentSystem, ScreenComponentSystem, ElementComponentSystem];
  options.resourceHandlers = [TextureHandler];
  options.devtools = import.meta.env.DEV;

  const app = new AppBase(canvas);
  app.init(options);
  app.setCanvasFillMode(FILLMODE_NONE, 1, 1);
  app.loader.disableRetry();
  app.graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio || 1, 1.6);

  const camera = new Entity("SpatialCamera", app);
  camera.addComponent("camera", {
    clearColor: new Color(0, 0, 0, 0),
    layers: [LAYERID_UI],
  });
  app.root.addChild(camera);

  const screen = new Entity("SpatialScreen", app);
  screen.addComponent("screen", {
    screenSpace: true,
    scaleMode: SCALEMODE_BLEND,
    scaleBlend: .5,
    referenceResolution: [DESIGN_SIZE, DESIGN_SIZE],
  });
  app.root.addChild(screen);

  const background = new Entity("Environment", app);
  background.addComponent("element", {
    type: ELEMENTTYPE_IMAGE,
    anchor: [0, 0, 0, 0],
    pivot: [.5, .5],
    fitMode: FITMODE_COVER,
    opacity: 1,
    drawOrder: 0,
  });
  screen.addChild(background);

  const decorRoot = new Entity("SpatialDecor", app);
  const itemRoot = new Entity("SpatialItems", app);
  const targetRoot = new Entity("SpatialTargets", app);
  screen.addChild(decorRoot);
  screen.addChild(itemRoot);
  screen.addChild(targetRoot);

  const items = new Map<string, ItemNode>();
  const targets = new Map<string, TargetNode>();
  const decor = new Map<string, DecorNode>();
  const textures = new Map<string, TextureRecord>();
  const loading = new Map<string, Promise<TextureRecord>>();
  const motions = new Map<Entity, Motion>();
  const spriteMotions = new Map<Entity, SpriteMotion>();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let scene: SpatialEngineScene = { items: [], targets: [] };
  let width = 1;
  let height = 1;
  let closed = false;
  let dropSequence = 0;
  let motionSequence = 0;
  let dragging: ItemNode | undefined;
  let pointer: { id: number; node: ItemNode; offsetX: number; offsetY: number; startX: number; startY: number } | undefined;
  let pointerTarget: { id: number; target: string } | undefined;
  let backdropSource: string | undefined;

  function requestRender() {
    app.renderNextFrame = true;
  }

  function fail(reason: unknown) {
    if (closed) return;
    host.dataset.engineStatus = "failed";
    host.dataset.engineError = reason instanceof Error ? reason.message : String(reason);
    callbacks.onError(reason);
  }

  function loadTexture(url: string) {
    const available = textures.get(url);
    if (available) return Promise.resolve(available);
    const pending = loading.get(url);
    if (pending) return pending;
    const promise = new Promise<TextureRecord>((resolve, reject) => {
      app.assets.loadFromUrl(url, "texture", (error, asset) => {
        if (error || !asset?.resource) {
          reject(error ?? new Error(`Texture did not load: ${url}`));
          return;
        }
        asset.resource.srgb = true;
        const record = { asset, texture: asset.resource };
        textures.set(url, record);
        resolve(record);
      });
    }).finally(() => loading.delete(url));
    loading.set(url, promise);
    return promise;
  }

  function applyTexture(entity: Entity, source: string, widthPx?: number, heightPx?: number, frames = 1) {
    return loadTexture(source).then(({ asset, texture }) => {
      if (closed || !entity.element || !entity.parent) return;
      entity.element.textureAsset = asset;
      if (widthPx !== undefined) {
        entity.element.width = widthPx;
        entity.element.height = heightPx ?? widthPx * texture.height / Math.max(1, texture.width / frames);
      }
      requestRender();
      if (!loading.size) {
        host.dataset.engineStatus = "ready";
        callbacks.onReady();
      }
    }).catch(fail);
  }

  function point(x: number, y: number, z = 0) {
    return { x: width * x / 100, y: height * (1 - y / 100), z };
  }

  function itemPosition(item: SpatialEngineItem) {
    const p = point(item.x, item.y, (item.layer ?? 3) * .0001);
    return p;
  }

  function itemWidth(item: SpatialEngineItem) {
    return Math.max(item.stationary || item.fitted ? 0 : 44, width * item.size / 100);
  }

  function setEntityPosition(entity: Entity, position: { x: number; y: number; z: number }) {
    entity.setLocalPosition(position.x, position.y, position.z);
  }

  function setImageGeometry(entity: Entity, item: SpatialEngineItem, sourceChanged = false) {
    if (!entity.element) return;
    const imageWidth = itemWidth(item);
    entity.element.width = imageWidth;
    const anchor = item.anchor ?? [50, 50];
    entity.element.pivot = new Vec2(anchor[0] / 100, 1 - anchor[1] / 100);
    entity.setLocalEulerAngles(0, 0, -(item.angle ?? 0));
    const cached = textures.get(item.src);
    const frames = item.spriteFrames ?? 1;
    if (cached) entity.element.height = imageWidth * cached.texture.height / Math.max(1, cached.texture.width / frames);
    else if (sourceChanged) applyTexture(entity, item.src, imageWidth, undefined, frames);
  }

  function setSpriteFrame(node: ItemNode, frame: number, frames: number) {
    const rect = new Vec4(frame / frames, 0, 1 / frames, 1);
    node.entity.element!.rect = rect;
    node.shadow.element!.rect = rect;
    node.glow.element!.rect = rect;
  }

  function startSprite(node: ItemNode, item: SpatialEngineItem) {
    const frames = item.spriteFrames ?? 1;
    if (frames <= 1) return;
    setSpriteFrame(node, 0, frames);
    spriteMotions.set(node.entity, {
      node,
      started: performance.now(),
      duration: item.spriteDurationMs ?? 690,
      frames,
    });
    requestRender();
  }

  function animate(entity: Entity, destination: { x: number; y: number; z: number }, duration = 280) {
    if (reducedMotion.matches) {
      setEntityPosition(entity, destination);
      return;
    }
    const motion: Motion = {
      entity,
      from: entity.getLocalPosition().clone(),
      to: entity.getLocalPosition().clone().set(destination.x, destination.y, destination.z),
      started: performance.now(),
      duration,
    };
    motions.set(entity, motion);
    motionSequence += 1;
    host.dataset.engineMotionSeq = String(motionSequence);
    host.dataset.engineMotion = String(motions.size);
    // AppBase update frames may be throttled when parallel browser contexts are
    // backgrounded. Settle the same motion on a timer so input never stays locked.
    window.setTimeout(() => {
      if (closed || motions.get(entity) !== motion) return;
      setEntityPosition(entity, destination);
      motions.delete(entity);
      host.dataset.engineMotion = String(motions.size);
      requestRender();
    }, duration + 80);
  }

  function targetAt(position: Vec3) {
    const x = position.x * 100 / width;
    const y = (1 - position.y / height) * 100;
    return [...scene.targets]
      .sort((a, b) => a.width * a.height - b.width * b.height)
      .find((target) => Math.abs(x - target.x) <= target.width / 2 && Math.abs(y - target.y) <= target.height / 2);
  }

  function targetAtPoint(x: number, y: number) {
    const percentX = x * 100 / width;
    const percentY = y * 100 / height;
    return [...scene.targets]
      .sort((a, b) => a.width * a.height - b.width * b.height)
      .find((target) => Math.abs(percentX - target.x) <= target.width / 2 && Math.abs(percentY - target.y) <= target.height / 2);
  }

  function localPointer(event: PointerEvent) {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) * width / Math.max(1, bounds.width),
      y: (event.clientY - bounds.top) * height / Math.max(1, bounds.height),
    };
  }

  function insideElement(node: ItemNode, x: number, y: number) {
    const corners = node.entity.element?.canvasCorners;
    if (!corners) return false;
    let inside = false;
    for (let index = 0, previous = corners.length - 1; index < corners.length; previous = index++) {
      const a = corners[index], b = corners[previous];
      const intersects = a.y > y !== b.y > y && x < (b.x - a.x) * (y - a.y) / (b.y - a.y || .0001) + a.x;
      if (intersects) inside = !inside;
    }
    return inside;
  }

  function pickItem(x: number, y: number) {
    return [...items.values()].reverse().find((node) =>
      !node.item.stationary && (!node.item.outermostId || node.item.outermostId === node.item.id) && insideElement(node, x, y),
    );
  }

  function effectiveItem(id: string) {
    const source = scene.items.find((item) => item.id === id);
    if (!source?.outermostId || source.outermostId === source.id) return source;
    return scene.items.find((item) => item.id === source.outermostId) ?? source;
  }

  function returnItem(node: ItemNode) {
    animate(node.entity, itemPosition(node.item), 210);
    node.entity.element!.opacity = 1;
    node.shadow.enabled = true;
    dragging = undefined;
  }

  function begin(node: ItemNode, x: number, y: number, pointerId: number) {
    // A new grab has priority over a previous snap/return animation. This keeps
    // input responsive even when a backgrounded browser throttles render frames.
    motions.delete(node.entity);
    host.dataset.engineMotion = String(motions.size);
    callbacks.onPick(node.item.id);
    dragging = node;
    node.origin.copy(node.entity.getLocalPosition());
    node.moved = false;
    node.shadow.enabled = false;
    node.entity.element!.opacity = .92;
    pointer = {
      id: pointerId,
      node,
      offsetX: x - node.origin.x,
      offsetY: (height - y) - node.origin.y,
      startX: x,
      startY: y,
    };
  }

  function commit(node: ItemNode) {
    const dropPosition = node.entity.getLocalPosition();
    const target = targetAt(dropPosition);
    dropSequence += 1;
    host.dataset.engineDropSeq = String(dropSequence);
    host.dataset.engineLastDrop = JSON.stringify({
      item: node.item.id,
      local: [dropPosition.x, dropPosition.y],
      percent: [dropPosition.x * 100 / width, (1 - dropPosition.y / height) * 100],
      target: target?.id ?? null,
    });
    if (!target || !callbacks.onDrop(node.item.id, target.id)) {
      returnItem(node);
      return;
    }
    const destination = point(target.x, target.y, (node.item.layer ?? 3) * .0001);
    animate(node.entity, destination, 180);
    node.shadow.enabled = true;
    dragging = undefined;
  }

  function recordTargetTap(targetId: string) {
    const target = scene.targets.find(({ id }) => id === targetId);
    const item = scene.items.find(({ id }) => id === scene.selected);
    dropSequence += 1;
    host.dataset.engineDropSeq = String(dropSequence);
    host.dataset.engineLastDrop = JSON.stringify({
      item: item?.id ?? scene.selected ?? null,
      local: target ? [width * target.x / 100, height * (1 - target.y / 100)] : null,
      percent: target ? [target.x, target.y] : null,
      target: targetId,
      input: "tap",
    });
  }

  function makeItem(item: SpatialEngineItem) {
    const glow = new Entity(`${item.id}:Glow`, app);
    glow.addComponent("element", {
      type: ELEMENTTYPE_IMAGE,
      anchor: [0, 0, 0, 0],
      pivot: [.5, .5],
      color: new Color(.18, 1, .88),
      opacity: 0,
      drawOrder: 20 + (item.layer ?? 3) * 3,
    });
    itemRoot.addChild(glow);

    const shadow = new Entity(`${item.id}:Shadow`, app);
    shadow.addComponent("element", {
      type: ELEMENTTYPE_IMAGE,
      anchor: [0, 0, 0, 0],
      pivot: [.5, .5],
      color: new Color(.06, .17, .20),
      opacity: item.fitted ? .17 : .27,
      drawOrder: 21 + (item.layer ?? 3) * 3,
    });
    itemRoot.addChild(shadow);

    const entity = new Entity(item.id, app);
    entity.addComponent("element", {
      type: ELEMENTTYPE_IMAGE,
      anchor: [0, 0, 0, 0],
      pivot: [.5, .5],
      useInput: !item.stationary,
      drawOrder: 22 + (item.layer ?? 3) * 3,
    });
    itemRoot.addChild(entity);
    const node: ItemNode = {
      entity,
      shadow,
      glow,
      source: undefined,
      item,
      origin: entity.getLocalPosition().clone(),
      moved: false,
    };

    return node;
  }

  function makeTarget(target: SpatialEngineTarget) {
    const entity = new Entity(`Target:${target.id}`, app);
    entity.addComponent("element", {
      type: ELEMENTTYPE_IMAGE,
      anchor: [0, 0, 0, 0],
      pivot: [.5, .5],
      color: new Color(.12, .88, .78),
      opacity: 0,
      useInput: false,
      drawOrder: 900,
    });
    targetRoot.addChild(entity);
    return { entity, target };
  }

  function makeDecor(value: SpatialEngineDecor) {
    const entity = new Entity(`Decor:${value.id}`, app);
    entity.addComponent("element", {
      type: ELEMENTTYPE_IMAGE,
      anchor: [0, 0, 0, 0],
      pivot: [.5, .5],
      opacity: value.opacity ?? 1,
      drawOrder: value.layer ?? 8,
    });
    decorRoot.addChild(entity);
    return { entity, source: undefined, decor: value };
  }

  function syncItem(node: ItemNode, item: SpatialEngineItem) {
    const sourceChanged = node.source !== item.src;
    const previous = node.item;
    node.item = item;
    node.source = item.src;
    setImageGeometry(node.entity, item, sourceChanged);
    setImageGeometry(node.shadow, item, sourceChanged);
    setImageGeometry(node.glow, item, sourceChanged);
    if (sourceChanged) {
      const frames = item.spriteFrames ?? 1;
      if (frames === 1) setSpriteFrame(node, 0, 1);
      applyTexture(node.entity, item.src, itemWidth(item), undefined, frames).then(() => startSprite(node, item));
      applyTexture(node.shadow, item.src, itemWidth(item), undefined, frames);
      applyTexture(node.glow, item.src, itemWidth(item), undefined, frames);
    }
    const destination = itemPosition(item);
    const changed = previous.x !== item.x || previous.y !== item.y || previous.angle !== item.angle || previous.size !== item.size;
    if (dragging !== node) {
      if (changed) animate(node.entity, destination, 310);
      else setEntityPosition(node.entity, destination);
    }
    const position = changed && !reducedMotion.matches ? node.entity.getLocalPosition() : destination;
    setEntityPosition(node.shadow, { x: position.x + 3, y: position.y - 7, z: position.z - .0002 });
    setEntityPosition(node.glow, { x: position.x, y: position.y, z: position.z - .0001 });
    node.shadow.element!.opacity = item.fitted ? .16 : .26;
    node.entity.element!.useInput = !item.stationary && (!item.outermostId || item.outermostId === item.id);
    const active = scene.selected === item.id || item.id === scene.items.find((candidate) => candidate.id === scene.selected)?.outermostId;
    node.glow.element!.opacity = active ? .28 : 0;
    node.glow.setLocalScale(active ? 1.09 : 1, active ? 1.09 : 1, 1);
  }

  function syncTarget(node: TargetNode, target: SpatialEngineTarget) {
    node.target = target;
    const position = point(target.x, target.y, .09);
    setEntityPosition(node.entity, position);
    node.entity.element!.width = width * target.width / 100;
    node.entity.element!.height = height * target.height / 100;
    const active = Boolean(scene.selected && scene.tapToPlace && !scene.verified);
    node.entity.element!.useInput = active;
    node.entity.element!.opacity = scene.highlight === target.id ? .15 : active && target.id !== "FLOOR" ? .045 : 0;
  }

  function syncDecor(node: DecorNode, value: SpatialEngineDecor) {
    const changed = node.source !== value.src;
    node.source = value.src;
    node.decor = value;
    const position = point(value.x, value.y, (value.layer ?? 8) * .0001);
    setEntityPosition(node.entity, position);
    node.entity.setLocalEulerAngles(0, 0, -(value.angle ?? 0));
    node.entity.element!.pivot = new Vec2((value.anchor?.[0] ?? 50) / 100, 1 - (value.anchor?.[1] ?? 50) / 100);
    node.entity.element!.width = width * value.width / 100;
    if (value.height !== undefined) node.entity.element!.height = height * value.height / 100;
    else {
      const cached = textures.get(value.src);
      if (cached) node.entity.element!.height = node.entity.element!.width * cached.texture.height / Math.max(1, cached.texture.width);
    }
    node.entity.element!.opacity = value.opacity ?? 1;
    if (value.fit === "cover") node.entity.element!.fitMode = FITMODE_COVER;
    if (changed) applyTexture(node.entity, value.src, node.entity.element!.width, value.height === undefined ? undefined : node.entity.element!.height);
  }

  function syncScene(next: SpatialEngineScene) {
    scene = next;
    if (scene.backdrop && scene.backdrop !== backdropSource) {
      backdropSource = scene.backdrop;
      applyTexture(background, scene.backdrop, width, height);
    }
    background.enabled = Boolean(scene.backdrop);
    background.element!.opacity = scene.backdropOpacity ?? 1;
    background.element!.width = width;
    background.element!.height = height;
    setEntityPosition(background, { x: width / 2, y: height / 2, z: 0 });

    const itemIds = new Set(scene.items.map(({ id }) => id));
    host.dataset.engineItems = scene.items.map(({ id, src, x, y, layer }) => `${id}=${src}@${x},${y},${layer ?? 3}`).join(" ");
    for (const [id, node] of items) {
      if (itemIds.has(id)) continue;
      node.entity.destroy();
      node.shadow.destroy();
      node.glow.destroy();
      items.delete(id);
    }
    for (const item of scene.items) {
      const node = items.get(item.id) ?? makeItem(item);
      if (!items.has(item.id)) items.set(item.id, node);
      syncItem(node, item);
    }

    const targetIds = new Set(scene.targets.map(({ id }) => id));
    for (const [id, node] of targets) {
      if (targetIds.has(id)) continue;
      node.entity.destroy();
      targets.delete(id);
    }
    for (const target of scene.targets) {
      const node = targets.get(target.id) ?? makeTarget(target);
      if (!targets.has(target.id)) targets.set(target.id, node);
      syncTarget(node, target);
    }

    const values = scene.decor ?? [];
    host.dataset.engineDecor = values.map(({ id }) => id).join(" ");
    host.dataset.engineDecorSources = values.map(({ id, src }) => `${id}=${src}`).join(" ");
    const decorIds = new Set(values.map(({ id }) => id));
    for (const [id, node] of decor) {
      if (decorIds.has(id)) continue;
      node.entity.destroy();
      decor.delete(id);
    }
    for (const value of values) {
      const node = decor.get(value.id) ?? makeDecor(value);
      if (!decor.has(value.id)) decor.set(value.id, node);
      syncDecor(node, value);
    }
    requestRender();
  }

  function resize() {
    width = Math.max(1, host.clientWidth);
    height = Math.max(1, host.clientHeight);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    app.graphicsDevice.resizeCanvas(width, height);
    screen.screen!.referenceResolution = new Vec2(width, height);
    syncScene(scene);
  }

  app.on("update", () => {
    if (!motions.size && !spriteMotions.size) return;
    const now = performance.now();
    for (const [entity, motion] of motions) {
      const t = math.clamp((now - motion.started) / motion.duration, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      entity.setLocalPosition(
        motion.from.x + (motion.to.x - motion.from.x) * eased,
        motion.from.y + (motion.to.y - motion.from.y) * eased,
        motion.to.z,
      );
      const node = [...items.values()].find((candidate) => candidate.entity === entity);
      if (node) {
        const p = entity.getLocalPosition();
        setEntityPosition(node.shadow, { x: p.x + 3, y: p.y - 7, z: p.z - .0002 });
        setEntityPosition(node.glow, { x: p.x, y: p.y, z: p.z - .0001 });
      }
      if (t >= 1) motions.delete(entity);
    }
    for (const [entity, sprite] of spriteMotions) {
      const t = math.clamp((now - sprite.started) / sprite.duration, 0, 1);
      const frame = Math.min(sprite.frames - 1, Math.floor(t * sprite.frames));
      setSpriteFrame(sprite.node, frame, sprite.frames);
      if (t >= 1) spriteMotions.delete(entity);
    }
    host.dataset.engineMotion = String(motions.size);
    requestRender();
  });

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  host.dataset.engineMotion = "0";
  host.dataset.engineMotionSeq = "0";
  host.dataset.engineDropSeq = "0";
  canvas.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || pointer || pointerTarget) return;
    const point = localPointer(event);
    const picked = pickItem(point.x, point.y);
    if (picked) {
      begin(picked, point.x, point.y, event.pointerId);
      canvas.setPointerCapture(event.pointerId);
      return;
    }
    if (scene.selected && scene.tapToPlace && !scene.verified) {
      const target = targetAtPoint(point.x, point.y);
      if (target) {
        pointerTarget = { id: event.pointerId, target: target.id };
        canvas.setPointerCapture(event.pointerId);
        return;
      }
    }
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!pointer || pointer.id !== event.pointerId) return;
    const point = localPointer(event);
    pointer.node.moved ||= Math.hypot(point.x - pointer.startX, point.y - pointer.startY) > 6;
    if (!pointer.node.moved) return;
    pointer.node.entity.setLocalPosition(
      point.x - pointer.offsetX,
      height - point.y - pointer.offsetY,
      pointer.node.entity.getLocalPosition().z,
    );
    requestRender();
  });
  const finishPointer = (event: PointerEvent, cancelled: boolean) => {
    if (pointerTarget?.id === event.pointerId) {
      const target = pointerTarget.target;
      pointerTarget = undefined;
      if (!cancelled) {
        recordTargetTap(target);
        callbacks.onTarget(target);
      }
      return;
    }
    if (!pointer || pointer.id !== event.pointerId) return;
    const active = pointer.node;
    pointer = undefined;
    if (cancelled) {
      returnItem(active);
    } else if (active.moved) {
      commit(active);
    } else {
      active.shadow.enabled = true;
      active.entity.element!.opacity = 1;
      dragging = undefined;
      if (scene.tapToPlace) callbacks.onSelect(scene.selected === active.item.id ? undefined : active.item.id);
    }
  };
  canvas.addEventListener("pointerup", (event) => finishPointer(event, false));
  canvas.addEventListener("pointercancel", (event) => finishPointer(event, true));
  app.start();
  resize();

  return {
    update(next: SpatialEngineScene) {
      if (!closed) syncScene(next);
    },
    focusItem(id?: string) {
      scene = { ...scene, selected: id };
      syncScene(scene);
    },
    focusTarget(id?: string) {
      scene = { ...scene, highlight: id };
      syncScene(scene);
    },
    destroy() {
      if (closed) return;
      closed = true;
      observer.disconnect();
      app.destroy();
      canvas.remove();
    },
  };
}
