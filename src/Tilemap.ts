import { Container, Sprite } from "pixi.js";
import { tileSize, tileTextures } from "./textures/tilemap";
import type { Rect, Vector2 } from "./type";

type TileIndex = keyof typeof tileTextures | 0;

const mapData: TileIndex[][] = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

export class Tilemap {
  mapContainer = new Container();
  tileSize = tileSize;

  constructor() {
    this.mapContainer.label = "Map";

    this.render();
  }

  positionToGrid({ x, y }: Vector2): Vector2 | null {
    const gridX = Math.floor(x / this.tileSize);
    const gridY = Math.floor(y / this.tileSize);

    if (gridY < 0 || gridY >= mapData.length || gridX < 0 || gridX >= mapData[0].length) {
      return null;
    }

    return { x: gridX, y: gridY };
  }

  isSolid(hitbox: Rect) {
    const topLeft = {
      x: hitbox.left,
      y: hitbox.top,
    };
    const topRight = {
      x: hitbox.right,
      y: hitbox.top,
    };
    const bottomLeft = {
      x: hitbox.left,
      y: hitbox.bottom,
    };
    const bottomRight = {
      x: hitbox.right,
      y: hitbox.bottom,
    };

    const points = [topLeft, topRight, bottomLeft, bottomRight];

    for (const point of points) {
      const grid = this.positionToGrid(point);
      if (!grid) {
        return true;
      }
      if (mapData[grid.y][grid.x] !== 0) {
        return true;
      }
    }
    return false;
  }

  getRect(position: Vector2): Rect | null {
    const grid = this.positionToGrid(position);
    if (!grid) {
      return null;
    }

    return {
      left: grid.x * this.tileSize,
      right: (grid.x + 1) * this.tileSize,
      top: grid.y * this.tileSize,
      bottom: (grid.y + 1) * this.tileSize,
    };
  }

  render() {
    this.mapContainer.removeChildren();

    for (let y = 0; y < mapData.length; y++) {
      for (let x = 0; x < mapData[y].length; x++) {
        const tileId = mapData[y][x];

        if (tileId !== 0) {
          const sprite = new Sprite(tileTextures[tileId]);
          sprite.x = x * this.tileSize;
          sprite.y = y * this.tileSize;
          this.mapContainer.addChild(sprite);
        }
      }
    }
  }
}
