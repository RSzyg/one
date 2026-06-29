import type { GLevelData } from "./GLevel";

export const level1: GLevelData = {
  name: "level1",
  playerSpawn: { x: 0, y: 0 },
  platforms: [
    { x: -200, y: 50, width: 400, height: 50 },
    { x: 50, y: -40, width: 50, height: 50 },
    { x: -100, y: -40, width: 50, height: 50 },
  ],
  lightSources: [
    { x: 120, y: -220, radius: 600, color: 0xfff8e7, intensity: 0.7 },
  ],
};
