import { Application, Container, Graphics } from "pixi.js";
import { Player } from "./Player";
import { Camera } from "./Camera";
import { InputSystem } from "./systems/InputSystem";
import { PhysicsSystem } from "./systems/PhysicsSystem";
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from "./const";

import "./main.css";
// import { Goldie } from "./sprites/Goldie";
import { Reckie } from "./actors/Reckie";
import { Obstacle } from "./Obstacle";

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
      antialias: true,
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

    const background = new Graphics().rect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT).fill("#263238");
    parallaxLayer.addChild(background);

    // TODO
    resize();

    InputSystem.init();
  };

  const start = () => {
    const camera = new Camera(world, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const player = new Player(new Reckie("#E2B370", 8, 36));
    const obstacleList = [
      new Obstacle(-200, 50, 400, 50, "#000"),
      new Obstacle(50, -40, 50, 50, "#000"),
      new Obstacle(-100, -40, 50, 50, "#000"),
    ];

    world.addChild(player.view);
    for (const obstacle of obstacleList) {
      world.addChild(obstacle.sprite);
    }

    app.ticker.add((ticker) => {
      const dt = ticker.deltaMS / 1000;

      player.update(dt);

      PhysicsSystem.update([player], obstacleList, [], dt);
      player.syncView();
      camera.follow(player.position.x, player.position.y);
      camera.update();
      InputSystem.update();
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
