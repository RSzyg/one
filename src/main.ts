import { Application, Container, Graphics } from "pixi.js";
import { PixelGirl } from "./PixelGirl";
import type { UserInput } from "./type";

import "./main.css";
import { Camera } from "./Camera";

const LOGICAL_WIDTH = 160;
const LOGICAL_HEIGHT = 90;

(async () => {
  const app = new Application();
  const stageContainer = new Container();
  const parallaxLayer = new Container();
  const world = new Container();
  const ui = new Container();
  const maskGraphics = new Graphics();

  let scale = 1;

  const userInput: UserInput = {
    left: false,
    right: false,
  };

  const resize = () => {
    const screenWidth = window.innerWidth;
    const screenHeight = window.innerHeight;

    scale = Math.floor(Math.min(screenWidth / LOGICAL_WIDTH, screenHeight / LOGICAL_HEIGHT));
    scale = Math.max(1, scale);

    // Scale
    stageContainer.scale.set(scale);

    // Center
    stageContainer.x = screenWidth / 2;
    stageContainer.y = screenHeight / 2;

    maskGraphics
      .clear()
      .rect(-LOGICAL_WIDTH / 2, -LOGICAL_HEIGHT / 2, LOGICAL_WIDTH, LOGICAL_HEIGHT)
      .fill(0xfff);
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
      background: "#000",
    });
    document.getElementById("app")!.appendChild(app.canvas);

    app.stage.addChild(stageContainer);
    stageContainer.addChild(parallaxLayer);
    stageContainer.addChild(world);
    stageContainer.addChild(ui);
    stageContainer.addChild(maskGraphics);
    stageContainer.mask = maskGraphics;

    const background = new Graphics()
      .rect(-LOGICAL_WIDTH / 2, -LOGICAL_HEIGHT / 2, LOGICAL_WIDTH, LOGICAL_HEIGHT)
      .fill("#1099bb");
    parallaxLayer.addChild(background);

    // TODO
    resize();
  };

  const start = () => {
    const camera = new Camera(world, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const pixelGirl = new PixelGirl();
    world.addChild(pixelGirl.view);

    // Input listener
    window.addEventListener("keydown", (e) => {
      if (e.code === "ArrowLeft") userInput.left = true;
      if (e.code === "ArrowRight") userInput.right = true;
      // Debug
      if (e.code === "KeyA") camera.transitionTo(-1, 0);
      if (e.code === "KeyD") camera.transitionTo(1, 0);
    });
    window.addEventListener("keyup", (e) => {
      if (e.code === "ArrowLeft") userInput.left = false;
      if (e.code === "ArrowRight") userInput.right = false;
    });

    app.ticker.add((time) => {
      pixelGirl.update(userInput, time.deltaTime);

      camera.update(time.deltaTime);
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
