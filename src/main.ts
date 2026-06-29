import { Application, Container, Graphics } from "pixi.js";
import { Player } from "./Player";
import { Camera } from "./Camera";
import { InputSystem } from "./systems/InputSystem";
import { PhysicsSystem } from "./systems/PhysicsSystem";
import { LightSystem } from "./systems/LightSystem";
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from "./const";

import "./main.css";
import { Reckie } from "./actors/Reckie";
import { Level } from "./levels/Level";
import { level1 } from "./levels/level1";

(async () => {
  const app = new Application();
  const stageContainer = new Container();
  const parallaxLayer = new Container();
  const world = new Container();
  const lightShadowLayer = new Container();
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
    lightShadowLayer.label = "Light & Shadow";
    ui.label = "UI";

    await app.init({
      resizeTo: window,
      antialias: true,
      roundPixels: true,
      background: "#000000",
    });
    document.getElementById("app")!.appendChild(app.canvas);

    app.stage.addChild(stageContainer);
    stageContainer.addChild(parallaxLayer);
    stageContainer.addChild(lightShadowLayer);
    stageContainer.addChild(world);
    stageContainer.addChild(ui);
    stageContainer.addChild(maskGraphics);
    stageContainer.mask = maskGraphics;

    const background = new Graphics().rect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT).fill("#263238");
    parallaxLayer.addChild(background);

    // TODO
    resize();

    InputSystem.init();
  };

  const start = () => {
    const camera = new Camera(world, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    const lightSystem = new LightSystem(LOGICAL_WIDTH, LOGICAL_HEIGHT);
    lightShadowLayer.addChild(lightSystem.container);

    const level = new Level(level1);
    const player = new Player(new Reckie("#E2B370", 8, 36));
    player.position.x = level.playerSpawn.x;
    player.position.y = level.playerSpawn.y;

    world.addChild(player.view);
    level.load(world);

    app.ticker.add((ticker) => {
      const dt = ticker.deltaMS / 1000;

      player.update(dt);

      PhysicsSystem.update([player], level.obstacles, [], dt);
      player.syncView();
      camera.follow(player.position.x, player.position.y);
      camera.update();
      InputSystem.update();

      lightSystem.render(
        level.lightSources,
        level.getShadowCasters(player.getBounds()),
        { x: world.x, y: world.y },
      );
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
