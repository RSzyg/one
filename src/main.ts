import { Application, Container, Graphics } from "pixi.js";
import { PixelGirl } from "./PixelGirl";
import { Camera } from "./Camera";
import { InputSystem } from "./systems/InputSystem";
import { PhysicsSystem } from "./systems/PhysicsSystem";
import { Tilemap } from "./Tilemap";
import { tileSize } from "./textures/tilemap";
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from "./const";

import "./main.css";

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

    // Scale
    stageContainer.scale.set(scale);

    // Setup pivot
    stageContainer.pivot.set(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2);

    // Center
    stageContainer.x = screenWidth / 2;
    stageContainer.y = screenHeight / 2;

    maskGraphics.clear().rect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT).fill(0xfff);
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
      background: "#000000",
    });
    document.getElementById("app")!.appendChild(app.canvas);

    app.stage.addChild(stageContainer);
    stageContainer.addChild(parallaxLayer);
    stageContainer.addChild(world);
    stageContainer.addChild(ui);
    stageContainer.addChild(maskGraphics);
    stageContainer.mask = maskGraphics;

    const background = new Graphics().rect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT).fill("#1099bb");
    parallaxLayer.addChild(background);

    // TODO
    resize();
  };

  const start = () => {
    const camera = new Camera(world, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const tilemap = new Tilemap();
    const pixelGirl = new PixelGirl();

    world.addChild(tilemap.mapContainer);
    world.addChild(pixelGirl.view);

    pixelGirl.position = { x: tileSize * 2, y: LOGICAL_HEIGHT - tileSize };

    // Input listener
    window.addEventListener("keydown", (e) => {
      // Debug
      if (e.code === "KeyA") camera.transitionTo(-1, 0);
      if (e.code === "KeyD") camera.transitionTo(1, 0);
    });

    const inputSystem = new InputSystem();
    const physicsSystem = new PhysicsSystem();

    app.ticker.add((time) => {
      inputSystem.update([pixelGirl]);
      physicsSystem.update(pixelGirl, [], tilemap, time.deltaTime);

      pixelGirl.render();

      // camera.update(time.deltaTime);
    });
  };

  await init();
  start();

  window.__PIXI_DEVTOOLS__ = {
    app: app,
    // If you are not using a pixi app, you can pass the renderer and stage directly
    // renderer: myRenderer,
    // stage: myStage,
  };
})();
