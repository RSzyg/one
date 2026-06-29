import { Application, Container, Graphics } from "pixi.js";
import { Player } from "./Player";
import { Camera } from "./Camera";
import { InputSystem } from "./systems/InputSystem";
import { PhysicsSystem } from "./systems/PhysicsSystem";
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

(async () => {
  const app = new Application();
  const stageContainer = new Container();
  const parallaxLayer = new Container();
  const world = new Container();
  const ui = new Container();
  const maskGraphics = new Graphics();

  let scale = 1;

  const resize = () => {
    const screenWidth = window.innerWidth;
    const screenHeight = window.innerHeight;

    scale = Math.floor(Math.min(screenWidth / LOGICAL_WIDTH, screenHeight / LOGICAL_HEIGHT));
    scale = Math.max(1, scale);

    stageContainer.scale.set(scale);
    stageContainer.pivot.set(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2);
    stageContainer.x = screenWidth / 2;
    stageContainer.y = screenHeight / 2;

    maskGraphics.clear().rect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT).fill(0xfff);
  };

  const createWorldReference = () => {
    const g = new Graphics();

    // Ground line at the bottom of the logical viewport
    g.rect(0, LOGICAL_HEIGHT - 1, LOGICAL_WIDTH, 1).fill("#cccccc");

    // Horizontal reference lines
    g.rect(0, LOGICAL_HEIGHT - 80, LOGICAL_WIDTH, 1).fill("#e0e0e0");
    g.rect(0, LOGICAL_HEIGHT - 160, LOGICAL_WIDTH, 1).fill("#e8e8e8");

    // Vertical tick marks every 100px for movement reference
    for (let x = -500; x <= LOGICAL_WIDTH + 500; x += 100) {
      const isMajor = x % 500 === 0;
      const h = isMajor ? 20 : 10;
      g.rect(x, LOGICAL_HEIGHT - h, 1, h).fill(isMajor ? "#aaaaaa" : "#cccccc");
    }

    return g;
  };

  const init = async () => {
    app.stage.label = "Game";
    stageContainer.label = "Stage";
    parallaxLayer.label = "Parallax Layer";
    world.label = "World";
    ui.label = "UI";

    await app.init({
      resizeTo: window,
      antialias: false,
      roundPixels: true,
      background: "#ffffff",
    });
    document.getElementById("app")!.appendChild(app.canvas);

    app.stage.addChild(stageContainer);
    stageContainer.addChild(parallaxLayer);
    stageContainer.addChild(world);
    stageContainer.addChild(ui);
    stageContainer.addChild(maskGraphics);
    stageContainer.mask = maskGraphics;

    // Bright white background
    const background = new Graphics().rect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT).fill("#ffffff");
    parallaxLayer.addChild(background);

    resize();

    InputSystem.init();
  };

  const start = async () => {
    const camera = new Camera(world, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Reference ground / grid for movement feedback
    world.addChild(createWorldReference());

    // Create animated character from sprite sheet
    const role = await AnimatedRole.create(characterConfig);
    const player = new Player(role);
    player.position.x = LOGICAL_WIDTH / 2;
    player.position.y = LOGICAL_HEIGHT;

    world.addChild(player.view);

    app.ticker.add((ticker) => {
      const dt = ticker.deltaMS / 1000;

      player.update(dt);

      PhysicsSystem.update([player], [], [], dt);
      player.syncView();
      camera.follow(player.position.x, player.position.y);
      camera.update();
      InputSystem.update();
    });
  };

  await init();
  await start();

  window.__PIXI_DEVTOOLS__ = {
    app: app,
  };
})();
