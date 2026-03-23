// description: This example demonstrates how to use a Container to group and manipulate multiple sprites
import { Application, Container } from "pixi.js";
import { PixelGirl } from "./PixelGirl";
import type { UserInput } from "./type";

import "./main.css";

const userInput: UserInput = {
  left: false,
  right: false,
};

(async () => {
  // Create a new application
  const app = new Application();
  app.stage.label = "Stage";
  // Initialize the application
  await app.init({ background: "#1099bb", resizeTo: window });
  // Append the application canvas to the document body
  document.getElementById("app")!.appendChild(app.canvas);

  // Input listener
  window.addEventListener("keydown", (e) => {
    if (e.code === "ArrowLeft") userInput.left = true;
    if (e.code === "ArrowRight") userInput.right = true;
  });
  window.addEventListener("keyup", (e) => {
    if (e.code === "ArrowLeft") userInput.left = false;
    if (e.code === "ArrowRight") userInput.right = false;
  });

  // Create and add a container to the stage
  const world = new Container();
  world.label = "World";
  app.stage.addChild(world);

  const pixelGirl = new PixelGirl();
  world.addChild(pixelGirl.view);

  // Move the container to the center
  world.x = app.screen.width / 2;
  world.y = app.screen.height / 2;

  // Listen for animate update
  app.ticker.add((time) => {
    // Continuously rotate the container!
    // * use delta to create frame-independent transform *
    // container.rotation -= 0.01 * time.deltaTime;
    pixelGirl.update(userInput, time.deltaTime);
  });

  window.__PIXI_DEVTOOLS__ = {
    app: app,
    // If you are not using a pixi app, you can pass the renderer and stage directly
    // renderer: myRenderer,
    // stage: myStage,
  };
})();
