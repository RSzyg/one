// import {
//   pixelGirlIdleTexture,
//   pixelGirlRun1Texture,
//   pixelGirlRun2Texture,
//   pixelGirlRun3Texture,
//   pixelGirlRun4Texture,
// } from "./textures/pixel-girl";
import type { EntityLike, EntityType, PlayerLike, Rect, Vector2 } from "./type";
import type { GRole } from "./actors/GRole";
import { Container } from "pixi.js";
import { InputSystem } from "./systems/InputSystem";
import { PhysicsSystem } from "./systems/PhysicsSystem";
// import type { Role } from "./sprites/Role";

// const stateTextures: Record<State, Texture[]> = {
//   idle: [pixelGirlIdleTexture],
//   run: [pixelGirlRun1Texture, pixelGirlRun2Texture, pixelGirlRun3Texture, pixelGirlRun4Texture],
//   // TODO
//   jump: [pixelGirlIdleTexture],
// };

// const animationSpeed = 0.1;
const moveSpeed = 4;
const jumpSpeed = 10;

export class Player implements PlayerLike {
  // Logic
  facing: -1 | 1 = 1;
  type: Extract<EntityType, "Player"> = "Player";
  position = { x: 0, y: 0 };
  velocity = { x: 0, y: 0 };
  isGrounded = false;

  // Renderer
  view: Container = new Container();

  private role: GRole;

  constructor(role: GRole) {
    this.role = role;
    this.role.sprite.anchor.set(0.5, 1); // Anchor at bottom center

    this.view.label = "Player";
    this.view.addChild(this.role.sprite);
  }

  onCollide(entity: EntityLike) {
    console.log("collide entity", entity);
  }

  update(dt: number) {
    this.handleInput(dt);
    this.role.update(dt);
    this.updateViewPosition();
  }

  private handleInput(dt: number) {
    this.velocity.x = 0;
    if (InputSystem.isPressed("ArrowLeft")) {
      this.facing = -1;
      this.velocity.x -= moveSpeed;
    } else if (InputSystem.isPressed("ArrowRight")) {
      this.facing = 1;
      this.velocity.x += moveSpeed;
    }
    if (InputSystem.isJustPressed("ArrowUp") && this.isGrounded) {
      this.velocity.y -= jumpSpeed;
      this.isGrounded = false;
    }

    if (!this.isGrounded) {
      this.velocity.y += PhysicsSystem.gravity * dt;
    }
  }

  private updateViewPosition() {
    // 1. Rendering sync
    this.view.x = Math.floor(this.position.x);
    this.view.y = Math.floor(this.position.y);

    // 2. Juice it!
  }

  getBounds(): Rect {
    return this.getBoundsByPosition(this.view.position);
  }

  getBoundsByPosition(pos: Vector2): Rect {
    return {
      left: pos.x - this.role.sprite.width * this.role.sprite.anchor.x,
      right: pos.x + this.role.sprite.width * (1 - this.role.sprite.anchor.x),
      top: pos.y - this.role.sprite.height * this.role.sprite.anchor.y,
      bottom: pos.y + this.role.sprite.height * (1 - this.role.sprite.anchor.y),
    };
  }

  getXByEdge(edgeX: number, pos: "left" | "right") {
    if (pos === "left") {
      return edgeX + this.role.sprite.width * this.role.sprite.anchor.x;
    }
    return edgeX - this.role.sprite.width * (1 - this.role.sprite.anchor.x);
  }

  getYByEdge(edgeY: number, pos: "top" | "bottom") {
    if (pos === "top") {
      return edgeY + this.role.sprite.height * this.role.sprite.anchor.y;
    }
    return edgeY - this.role.sprite.height * (1 - this.role.sprite.anchor.y);
  }
}
