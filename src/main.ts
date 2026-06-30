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

// ── World reference lines (drawn each frame, offset by camera) ──

function drawWorldReference(renderer: Renderer, worldX: number, worldY: number): void {
  for (let x = -500; x <= LOGICAL_WIDTH + 500; x += 100) {
    const isMajor = x % 500 === 0;
    const h = isMajor ? 20 : 10;
    const color = isMajor ? "#aaaaaa" : "#cccccc";
    renderer.shapeRenderer.rect(worldX + x, worldY + LOGICAL_HEIGHT - h, 1, h, color);
  }
}

// ── Bootstrap ──

(async () => {
  const appDiv = document.getElementById("app")!;

  // 1. Create renderer
  const renderer = new Renderer();
  await renderer.init(appDiv);
  renderer.resize();

  // 2. Create texture manager
  const textureManager = new TextureManager(renderer.device);

  // 3. Build scene graph
  const parallaxLayer = new Node();
  const world = new Node();
  const ui = new Node();

  parallaxLayer.label = "Parallax Layer";
  world.label = "World";
  ui.label = "UI";

  renderer.stage.addChild(parallaxLayer);
  renderer.stage.addChild(world);
  renderer.stage.addChild(ui);

  // 4. Camera
  const camera = new Camera(world, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  // 5. Input
  InputSystem.init();

  // 6. Create character
  const role = await AnimatedRole.create(characterConfig, textureManager);

  // 7. Create player
  const player = new Player(role);
  player.position.x = LOGICAL_WIDTH / 2;
  player.position.y = LOGICAL_HEIGHT;

  world.addChild(player.view);

  // 8. Create mirror (child of player.view, flipped downward at feet)
  const mirror = new MirrorNode();
  mirror.label = "Mirror";
  mirror.scaleY = -1; // flip vertically (extends downward from feet)
  mirror.fadeRatio = 0.4; // fade to 0 at 60% body height (tune here)
  mirror.maxAlpha = 0.2; // max alpha at feet (tune here)
  player.view.addChild(mirror);

  // 9. Game loop
  renderer.onUpdate((dt) => {
    // Queue background (fixed position, no camera offset)
    renderer.shapeRenderer.rect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, "#ffffff");

    // Queue world reference lines (offset by camera)
    drawWorldReference(renderer, world.x, world.y);

    // Sync mirror from character sprite
    mirror.syncFrom(role.sprite);
    mirror.scaleX = role.sprite.scaleX; // follow character facing direction

    // Update game
    player.update(dt);
    player.syncView();
    camera.follow(player.position.x, player.position.y);
    camera.update();

    // Update sprite animation
    role.sprite.update(dt);

    InputSystem.update();
  });

  renderer.start();
})();
