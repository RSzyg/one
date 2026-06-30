export function lerp(current: number, target: number, lerpFactor: number): number {
  return current + (target - current) * lerpFactor;
}
