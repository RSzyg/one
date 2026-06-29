import { describe, it, expect } from "vitest";
import { PhysicsSystem } from "./PhysicsSystem";
import type { PlayerLike, ObstacleLike, Rect, Vector2 } from "../type";

// ---------------------------------------------------------------------------
// Helpers – lightweight mocks without PixiJS dependencies
// ---------------------------------------------------------------------------

function createMockPlayer(
  x: number,
  y: number,
  vx: number,
  width: number,
  height: number,
  anchorX = 0.5,
  anchorY = 1,
): PlayerLike & {
  position: Vector2;
  velocity: { x: number };
} {
  return {
    type: "Player",
    position: { x, y },
    velocity: { x: vx },

    getBounds(): Rect {
      return this.getBoundsByPosition({ x: this.position.x, y: this.position.y });
    },

    getBoundsByPosition(pos: Vector2): Rect {
      return {
        left: pos.x - width * anchorX,
        right: pos.x + width * (1 - anchorX),
        top: pos.y - height * anchorY,
        bottom: pos.y + height * (1 - anchorY),
      };
    },

    getXByEdge(edgeX: number, side: "left" | "right"): number {
      if (side === "left") return edgeX + width * anchorX;
      return edgeX - width * (1 - anchorX);
    },

    onCollide() {},
  };
}

function createMockObstacle(
  left: number,
  top: number,
  right: number,
  bottom: number,
): ObstacleLike {
  return {
    type: "Obstacle",
    getBounds: () => ({ left, right, top, bottom }),
  };
}

// ---------------------------------------------------------------------------
// Common test setup
// ---------------------------------------------------------------------------
const PLAYER_WIDTH = 24;
const PLAYER_HEIGHT = 32;

// ---------------------------------------------------------------------------
// Tests – horizontal-only collision
// ---------------------------------------------------------------------------

describe("PhysicsSystem – Horizontal Collision", () => {
  it("should stop when moving right into a wall", () => {
    const player = createMockPlayer(45, 50, 200, PLAYER_WIDTH, PLAYER_HEIGHT);
    const wall = createMockObstacle(50, 0, 100, 100);
    PhysicsSystem.update([player], [wall], [], 1 / 60);

    // player right edge should be at wall.left (50)
    // right edge = position.x + PLAYER_WIDTH * (1 - 0.5) = position.x + 12
    // So position.x + 12 = 50 => position.x = 38
    expect(player.position.x).toBeCloseTo(38, 0);
    expect(player.velocity.x).toBe(0);
  });

  it("should stop when moving left into a wall", () => {
    const player = createMockPlayer(-45, 50, -200, PLAYER_WIDTH, PLAYER_HEIGHT);
    const wall = createMockObstacle(-100, 0, -50, 100);
    PhysicsSystem.update([player], [wall], [], 1 / 60);

    // player left edge at wall.right (-50), left = position.x - 12 => position.x = -38
    expect(player.position.x).toBeCloseTo(-38, 0);
    expect(player.velocity.x).toBe(0);
  });

  it("should not reposition player if already touching and not moving into obstacle", () => {
    // player right edge touching wall left edge, velocity=0
    const player = createMockPlayer(38, 50, 0, PLAYER_WIDTH, PLAYER_HEIGHT);
    const wall = createMockObstacle(50, 0, 100, 100);
    PhysicsSystem.update([player], [wall], [], 1 / 60);

    expect(player.position.x).toBe(38);
    expect(player.velocity.x).toBe(0);
  });

  it("should handle simultaneous left and right walls (player in corridor)", () => {
    // Player between two walls, moving right toward the right wall
    const player = createMockPlayer(30, 50, 300, PLAYER_WIDTH, PLAYER_HEIGHT);
    const leftWall = createMockObstacle(-50, 0, -40, 100);
    const rightWall = createMockObstacle(40, 0, 50, 100);
    PhysicsSystem.update([player], [leftWall, rightWall], [], 1 / 60);

    // Should be stopped by the right wall: right edge at wall.left (40)
    // right edge = position.x + 12 = 40 => position.x = 28
    expect(player.position.x).toBeCloseTo(28, 0);
    expect(player.velocity.x).toBe(0);
  });

  it("should pass through gaps between obstacles (no collision)", () => {
    const player = createMockPlayer(0, 50, 200, PLAYER_WIDTH, PLAYER_HEIGHT);
    const wallA = createMockObstacle(-100, 0, -60, 100);
    const wallB = createMockObstacle(60, 0, 100, 100);
    PhysicsSystem.update([player], [wallA, wallB], [], 1 / 60);

    // Player passes through the gap between -60 and 60
    expect(player.position.x).toBeCloseTo(0 + 200 * (1 / 60), 0);
    expect(player.velocity.x).toBe(200);
  });

});
