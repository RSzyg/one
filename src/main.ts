import { MirrorNode, Renderer, Node, TextureManager } from "./renderer";
import { Player } from "./Player";
import { Camera } from "./Camera";
import { InputSystem } from "./systems/InputSystem";
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from "./const";

import "./main.css";
import { AnimatedRole } from "./actors/AnimatedRole";
import type { CharacterConfig } from "./actors/AnimatedRole";

// ── Character definition ──
// goldie.png is 128×320
const characterConfig: CharacterConfig = {
  textureUrl: "/assets/goldie.png",
  animations: {
    idle: [
      { x: 0, y: 48, width: 32, height: 24 },
      { x: 32, y: 48, width: 32, height: 24 },
    ],
    walk: [
      { x: 0, y: 248, width: 32, height: 24 },
      { x: 32, y: 248, width: 32, height: 24 },
      { x: 64, y: 248, width: 32, height: 24 },
      { x: 96, y: 248, width: 32, height: 24 },
    ],
  },
  speed: 240,
  collisionWidth: 96,
  collisionHeight: 72,
  spriteScale: 2,
  anchor: { x: 0.5, y: 1 },
};

// ── Canvas 2D overlay (debug reference lines) ──

function createOverlayCanvas(container: HTMLElement): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.style.position = "absolute";
  canvas.style.top = "0";
  canvas.style.left = "0";
  canvas.style.pointerEvents = "none"; // clicks pass through to WebGPU canvas
  container.appendChild(canvas);
  return canvas.getContext("2d")!;
}

function drawReferenceLines(
  ctx: CanvasRenderingContext2D,
  renderer: Renderer,
  worldX: number,
  worldY: number,
): void {
  const { viewportX, viewportY, scale } = renderer;

  // Clear the overlay
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  for (let x = -500; x <= LOGICAL_WIDTH + 500; x += 100) {
    const isMajor = x % 500 === 0;
    const h = isMajor ? 20 : 10;

    // Logical → screen
    const sx = viewportX + (worldX + x) * scale;
    const sy = viewportY + (worldY + LOGICAL_HEIGHT - h) * scale;

    ctx.fillStyle = isMajor ? "#aaaaaa" : "#cccccc";
    ctx.fillRect(Math.floor(sx), Math.floor(sy), Math.max(1, scale), h * scale);
  }
}

// ── Bootstrap ──

(async () => {
  const appDiv = document.getElementById("app")!;

  // 1. Create renderer
  const renderer = new Renderer();
  await renderer.init(appDiv);

  // 2. Create debug overlay (before resize so it's visible immediately)
  const overlayCtx = createOverlayCanvas(appDiv);

  renderer.resize();

  // 3. Create texture manager
  const textureManager = new TextureManager(renderer.device);

  // 4. Build scene graph
  const parallaxLayer = new Node();
  const world = new Node();
  const ui = new Node();

  parallaxLayer.label = "Parallax Layer";
  world.label = "World";
  ui.label = "UI";

  renderer.stage.addChild(parallaxLayer);
  renderer.stage.addChild(world);
  renderer.stage.addChild(ui);

  // 5. Camera
  const camera = new Camera(world, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  // 6. Input
  InputSystem.init();

  // 7. Create character
  const role = await AnimatedRole.create(characterConfig, textureManager);

  // 8. Create player
  const player = new Player(role);
  player.position.x = LOGICAL_WIDTH / 2;
  player.position.y = LOGICAL_HEIGHT;

  world.addChild(player.view);

  // 9. Create mirror
  const mirror = new MirrorNode();
  mirror.label = "Mirror";
  mirror.scaleY = -1;
  mirror.fadeRatio = 0.4;
  mirror.maxAlpha = 0.2;
  player.view.addChild(mirror);

  // 10. Sync overlay canvas size with window
  const syncOverlaySize = () => {
    overlayCtx.canvas.width = window.innerWidth;
    overlayCtx.canvas.height = window.innerHeight;
  };
  syncOverlaySize();
  window.addEventListener("resize", () => {
    renderer.resize();
    syncOverlaySize();
  });

  // 11. Game loop
  renderer.onUpdate((dt) => {
    // Draw reference lines on Canvas 2D overlay
    drawReferenceLines(overlayCtx, renderer, world.x, world.y);

    // Sync mirror
    mirror.syncFrom(role.sprite);
    mirror.scaleX = role.sprite.scaleX;

    // Update game
    player.update(dt);
    player.syncView();
    camera.follow(player.position.x, player.position.y);
    camera.update();
    role.sprite.update(dt);
    InputSystem.update();
  });

  renderer.start();
})();
