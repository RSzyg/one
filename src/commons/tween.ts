export function lerp(current: number, target: number, lerpFactor: number, dt: number = 1): number {
  return current + (target - current) * lerpFactor * dt;
}
