/** Sprite sheet frame definition (pixel coordinates in source image) */
export interface FrameDef {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Normalized UV coordinates for a sub-region of a texture */
export interface FrameUV {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

/** Animation state → frame definitions */
export interface AnimationFrames {
  idle: FrameDef[];
  walk: FrameDef[];
}

/** Texture sampling mode */
export type ScaleMode = "nearest" | "linear";

/** Loaded GPU texture + its sampler + cached view */
export interface TextureHandle {
  gpuTexture: GPUTexture;
  gpuSampler: GPUSampler;
  textureView: GPUTextureView;
  width: number;
  height: number;
}

/** A 2D vertex for quad rendering */
export interface Vertex2D {
  position: [number, number];
  uv: [number, number];
}
