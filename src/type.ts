export type Input = {
  left: boolean;
  right: boolean;
};

export type Vector2 = {
  x: number;
  y: number;
};

export type Rect = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};

export type EntityType = "Player";

export type EntityLike = {
  type: EntityType;
  position: Vector2;
  velocity: Vector2;
  hitbox: Rect;
  // TODO
  hitboxRange: Vector2;
  getHitboxByPosition: (pos: Vector2) => Rect;
  onCollide?: (entity: EntityLike) => void;
};
