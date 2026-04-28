import { describe, it, expect } from "vitest";
import { PhysicsSystem } from "./PhysicsSystem"; // 修改为你实际路径
import type { PlayerLike, ObstacleLike, Rect, Vector2 } from "../type"; // 修改为你实际路径

// ---------------------------------------------------------------------------
// Helpers – create lightweight mock objects without PixiJS dependencies
// ---------------------------------------------------------------------------

/** Create a minimal PlayerLike for physics testing */
function createMockPlayer(
  x: number,
  y: number,
  vx: number,
  vy: number,
  width: number,
  height: number,
  anchorX = 0.5,
  anchorY = 1, // bottom center
): PlayerLike & {
  position: Vector2;
  velocity: Vector2;
  isGrounded: boolean;
} {
  return {
    type: "Player",
    position: { x, y },
    velocity: { x: vx, y: vy },
    isGrounded: false,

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

    getYByEdge(edgeY: number, side: "top" | "bottom"): number {
      if (side === "top") return edgeY + height * anchorY;
      return edgeY - height * (1 - anchorY);
    },

    onCollide() {},
  };
}

/** Create a static rectangle obstacle */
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
// Common test setup – player size as used in your Reckie (8x36)
// ---------------------------------------------------------------------------
const PLAYER_WIDTH = 8;
const PLAYER_HEIGHT = 36;

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("PhysicsSystem – Collision Detection", () => {
  // 1) Land on ground
  it("should land on top of an obstacle", () => {
    const player = createMockPlayer(0, 45, 0, 300, PLAYER_WIDTH, PLAYER_HEIGHT);
    const ground = createMockObstacle(-100, 50, 100, 100);
    PhysicsSystem.update([player], [ground], [], 1 / 60);
    expect(player.position.y).toBeCloseTo(50); // 站到顶部
    expect(player.velocity.y).toBe(0);
    expect(player.isGrounded).toBe(true);
  });

  // 2) Head bump (jump upward into ceiling)
  it("should stop when hitting a ceiling", () => {
    const player = createMockPlayer(0, 57, 0, -200, PLAYER_WIDTH, PLAYER_HEIGHT);
    const ceiling = createMockObstacle(-50, 0, 50, 20);
    PhysicsSystem.update([player], [ceiling], [], 1 / 60);
    expect(player.position.y).toBeCloseTo(56); // 头顶对齐天花板底部
    expect(player.velocity.y).toBe(0);
    expect(player.isGrounded).toBe(false);
  });

  // 3) Horizontal wall push – right side
  it("should be pushed out when moving right into a wall", () => {
    const player = createMockPlayer(45, 50, 200, 0, PLAYER_WIDTH, PLAYER_HEIGHT);
    const wall = createMockObstacle(50, 0, 100, 100);
    PhysicsSystem.update([player], [wall], [], 1 / 60);

    // player right edge should be at wall.left (50)
    // right edge = position.x + PLAYER_WIDTH * (1 - 0.5) = position.x + 4
    // So position.x + 4 = 50 => position.x = 46
    expect(player.position.x).toBeCloseTo(46, 0);
    expect(player.velocity.x).toBe(0);
  });

  // 4) Horizontal wall push – left side
  it("should be pushed out when moving left into a wall", () => {
    const player = createMockPlayer(-45, 50, -200, 0, PLAYER_WIDTH, PLAYER_HEIGHT);
    const wall = createMockObstacle(-100, 0, -50, 100);
    PhysicsSystem.update([player], [wall], [], 1 / 60);

    // player left edge at wall.right (-50), left = position.x - 4 => position.x = -46
    expect(player.position.x).toBeCloseTo(-46, 0);
    expect(player.velocity.x).toBe(0);
  });

  // 5) THE BUG SCENARIO: jump up-right into a corner (wall on right, ceiling above)
  it("should not be pushed below an obstacle when jumping upward against a wall", () => {
    // player is to the left of a wall, moving right and up.
    // Simultaneously there is a ceiling above the wall.
    // The old offset (+0.01) would sometimes push the player *below* the wall.
    const player = createMockPlayer(45, 56, 200, -200, PLAYER_WIDTH, PLAYER_HEIGHT);
    const wall = createMockObstacle(50, 0, 100, 100);
    const ceiling = createMockObstacle(0, 0, 100, 20); // covers above the wall as well

    PhysicsSystem.update([player], [wall, ceiling], [], 1 / 60);

    // player should be stopped horizontally by the wall
    expect(player.position.x).toBeCloseTo(46, 0);
    // player should be stopped vertically by the ceiling, NOT pushed down
    expect(player.position.y).toBeCloseTo(56, 0); // top touches ceiling bottom (20)
    expect(player.velocity.y).toBe(0);
    expect(player.isGrounded).toBe(false);
  });

  // 6) Double collision: right wall + floor at the same time (corner landing)
  it("should handle simultaneous horizontal and vertical collisions", () => {
    const player = createMockPlayer(45, 50, 200, 300, PLAYER_WIDTH, PLAYER_HEIGHT);
    const wall = createMockObstacle(50, 0, 100, 100);
    const floor = createMockObstacle(-100, 50, 100, 100); // floor at y=50
    PhysicsSystem.update([player], [wall, floor], [], 1 / 60);

    // horizontally blocked by wall
    expect(player.position.x).toBeCloseTo(46, 0);
    // vertically lands on floor
    expect(player.position.y).toBeCloseTo(50, 0);
    expect(player.isGrounded).toBe(true);
    expect(player.velocity.x).toBe(0);
    expect(player.velocity.y).toBe(0);
  });

  // 7) Exact overlap – no movement (velocity zero) should not reposition
  it("should not reposition the player if already touching and not moving into obstacle", () => {
    // player standing exactly on ground
    const player = createMockPlayer(0, 50, 0, 0, PLAYER_WIDTH, PLAYER_HEIGHT);
    const ground = createMockObstacle(-100, 50, 100, 100);
    PhysicsSystem.update([player], [ground], [], 1 / 60);

    expect(player.position.x).toBe(0);
    expect(player.position.y).toBe(50);
    expect(player.isGrounded).toBe(true);
  });

  // 8) High speed should not tunnel through thin obstacles
  it("should stop at the surface even with very high speed (no tunnelling)", () => {
    const player = createMockPlayer(0, 0, 0, 5000, PLAYER_WIDTH, PLAYER_HEIGHT);
    const thinFloor = createMockObstacle(-100, 50, 100, 52); // 2px thick
    PhysicsSystem.update([player], [thinFloor], [], 1 / 60);

    // must land on top (y=50) and not pass through
    expect(player.position.y).toBeCloseTo(50, 0);
    expect(player.isGrounded).toBe(true);
  });
});
