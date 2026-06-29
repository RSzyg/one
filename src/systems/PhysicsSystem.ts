import type { ObstacleLike, PlayerLike, TriggerLike } from "../type";

/**
 * Horizontal-only physics system.
 * Resolves x-axis collisions between players and obstacles.
 * No gravity, no vertical resolution.
 */
export class PhysicsSystem {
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
      const playerBounds = player.getBoundsByPosition({
        x: nextX,
        y: player.position.y,
      });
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

    player.position.x = nextX;
  }

  private static checkPlayerCollideTrigger(
    player: PlayerLike,
    triggerList: TriggerLike[],
  ) {
    for (const trigger of triggerList) {
      const playerBounds = player.getBounds();
      const triggerBounds = trigger.getBounds();
      if (this.checkAABB(playerBounds, triggerBounds)) {
        player.onCollide?.(trigger);
        trigger.onCollide?.(player);
      }
    }
  }

  private static checkAABB(
    rectA: { left: number; right: number; top: number; bottom: number },
    rectB: { left: number; right: number; top: number; bottom: number },
  ) {
    return (
      rectA.left < rectB.right &&
      rectA.right > rectB.left &&
      rectA.top < rectB.bottom &&
      rectA.bottom > rectB.top
    );
  }
}
