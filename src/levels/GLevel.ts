export interface GPlatform {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GMap {
  platforms: GPlatform[];
}

export interface GLevel {
  map: GMap;
}
