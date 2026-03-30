import type { Container } from "pixi.js";
import type { Rect, Vector2 } from "./type";

export class Hitbox {
  parent: Container;
  range: Vector2;
  anchor: Vector2;
  buffer: Vector2;

  constructor(parent: Container, range: Vector2, anchor: Vector2, buffer: Vector2) {
    this.parent = parent;
    this.range = range;
    this.anchor = anchor;
    this.buffer = buffer;
  }

  getBounds(): Rect {
    return this.getBoundsByPosition(this.parent.position);
  }

  getBoundsByPosition(pos: Vector2): Rect {
    return {
      left: pos.x - this.range.x * this.anchor.x + this.buffer.x,
      right: pos.x + this.range.x * (1 - this.anchor.x) - this.buffer.x,
      top: pos.y - this.range.y * this.anchor.y + this.buffer.y,
      bottom: pos.y + this.range.y * (1 - this.anchor.y) - this.buffer.y,
    };
  }

  getXByEdge(edgeX: number, pos: "left" | "right") {
    if (pos === "left") {
      return edgeX + this.range.x * this.anchor.x;
    }
    return edgeX - this.range.x * (1 - this.anchor.x);
  }

  getYByEdge(edgeY: number, pos: "top" | "bottom") {
    if (pos === "top") {
      return edgeY + this.range.y * this.anchor.y;
    }
    return edgeY - this.range.y * (1 - this.anchor.y);
  }
}
