import type { ObstacleLike, PlayerLike, Rect, TriggerLike } from "../type";

export class PhysicsSystem {
  static gravity = 1200;

  static update(
    playerList: PlayerLike[],
    obstacleList: ObstacleLike[],
    triggerList: TriggerLike[],
    dt: number,
  ) {
    for (const player of playerList) {
      this.checkPlayerCollideObstacle(player, obstacleList, dt);
      this.checkPlayerCollideTrigger(player, triggerList);
    }
  }

  private static checkPlayerCollideObstacle(
    player: PlayerLike,
    obstacleList: ObstacleLike[],
    dt: number,
  ) {
    let nextX = player.position.x + player.velocity.x * dt;
    for (const obstacle of obstacleList) {
      const playerBounds = player.getBoundsByPosition({ x: nextX, y: player.position.y });
      const obstacleBounds = obstacle.getBounds();

      if (this.checkAABB(playerBounds, obstacleBounds)) {
        nextX =
          player.velocity.x > 0
            ? player.getXByEdge(obstacleBounds.left, "right")
            : player.getXByEdge(obstacleBounds.right, "left");
        player.velocity.x = 0;
        break;
      }
    }

    let nextY = player.position.y + player.velocity.y * dt;
    for (const obstacle of obstacleList) {
      const yOffset = player.velocity.y > 0 ? 0.01 : 0;
      const playerBounds = player.getBoundsByPosition({ x: nextX, y: nextY + yOffset });
      const obstacleBounds = obstacle.getBounds();

      if (this.checkAABB(playerBounds, obstacleBounds)) {
        const wasFalling = player.velocity.y >= 0;
        if (!wasFalling) {
          player.onHeadBump?.();
        }
        // ---------- DEBUG LOG START ----------
        const hOverlap = Math.min(
          playerBounds.right - obstacleBounds.left,
          obstacleBounds.right - playerBounds.left,
        );
        const directionTag = wasFalling ? "Downward" : "Upward";
        console.groupCollapsed(
          `[PHYSICS DEBUG] ${directionTag} collision at frame ${performance.now().toFixed(0)}`,
        );
        console.log(
          `Player pos: (${player.position.x.toFixed(4)}, ${player.position.y.toFixed(4)})`,
        );
        console.log(`Velocity: (${player.velocity.x.toFixed(2)}, ${player.velocity.y.toFixed(2)})`);
        console.log(`NextX after horizontal fix: ${nextX.toFixed(4)}`);
        console.log(`NextY before vertical fix: ${nextY.toFixed(4)}`);
        console.log(
          `Player bounds: left=${playerBounds.left.toFixed(4)}, right=${playerBounds.right.toFixed(4)}, top=${playerBounds.top.toFixed(4)}, bottom=${playerBounds.bottom.toFixed(4)}`,
        );
        console.log(
          `Obstacle bounds: left=${obstacleBounds.left}, right=${obstacleBounds.right}, top=${obstacleBounds.top}, bottom=${obstacleBounds.bottom}`,
        );
        console.log(`Horizontal overlap: ${hOverlap.toFixed(6)}`);
        console.log(`wasFalling: ${wasFalling}`);
        console.groupEnd();
        // ---------- DEBUG LOG END ----------
        nextY = wasFalling
          ? player.getYByEdge(obstacleBounds.top, "bottom")
          : player.getYByEdge(obstacleBounds.bottom, "top");
        player.velocity.y = 0;
        break;
      }
    }

    player.position.x = nextX;
    player.position.y = nextY;
    player.isGrounded = this.checkGrounded(player, obstacleList);
  }

  private static checkPlayerCollideTrigger(player: PlayerLike, triggerList: TriggerLike[]) {
    for (const trigger of triggerList) {
      const playerBounds = player.getBounds();
      const triggerBounds = trigger.getBounds();
      if (this.checkAABB(playerBounds, triggerBounds)) {
        player.onCollide?.(trigger);
        trigger.onCollide?.(player);
      }
    }
  }

  private static checkGrounded(player: PlayerLike, obstacleList: ObstacleLike[]): boolean {
    const probeBounds = player.getBoundsByPosition({
      x: player.position.x,
      y: player.position.y + 1,
    });
    for (const obstacle of obstacleList) {
      if (this.checkAABB(probeBounds, obstacle.getBounds())) {
        return true;
      }
    }
    return false;
  }

  private static checkAABB(rectA: Rect, rectB: Rect) {
    return (
      rectA.left < rectB.right &&
      rectA.right > rectB.left &&
      rectA.top < rectB.bottom &&
      rectA.bottom > rectB.top
    );
  }
}
