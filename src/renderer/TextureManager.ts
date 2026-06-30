import type { FrameDef, FrameUV, ScaleMode, TextureHandle } from "./types";

/**
 * Loads images and creates GPU textures + samplers.
 * Each texture owns its sampler so different textures
 * can use different filtering (nearest for pixel art, linear for smooth).
 */
export class TextureManager {
  private device: GPUDevice;
  private textures: Map<string, TextureHandle> = new Map();

  constructor(device: GPUDevice) {
    this.device = device;
  }

  // ── Public API ──

  /**
   * Load a texture from a URL.
   * @param url - Path to the image file
   * @param scaleMode - "nearest" for pixel art (default), "linear" for smooth
   */
  async load(url: string, scaleMode: ScaleMode = "nearest"): Promise<TextureHandle> {
    const existing = this.textures.get(url);
    if (existing) return existing;

    // 1. Fetch and decode
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to load texture: ${url}`);
    const blob = await response.blob();
    const imageBitmap = await createImageBitmap(blob);

    const width = imageBitmap.width;
    const height = imageBitmap.height;

    // 2. Create GPU texture
    const gpuTexture = this.device.createTexture({
      size: { width, height },
      format: "rgba8unorm",
      usage:
        GPUTextureUsage.TEXTURE_BINDING |
        GPUTextureUsage.COPY_DST |
        GPUTextureUsage.RENDER_ATTACHMENT,
    });

    this.device.queue.copyExternalImageToTexture(
      { source: imageBitmap },
      { texture: gpuTexture },
      { width, height },
    );

    imageBitmap.close(); // free the bitmap

    // 3. Create sampler
    const filter: GPUFilterMode = scaleMode === "nearest" ? "nearest" : "linear";
    const gpuSampler = this.device.createSampler({
      magFilter: filter,
      minFilter: filter,
      addressModeU: "clamp-to-edge",
      addressModeV: "clamp-to-edge",
    });

    const textureView = gpuTexture.createView();

    const handle: TextureHandle = { gpuTexture, gpuSampler, textureView, width, height };
    this.textures.set(url, handle);
    return handle;
  }

  /** Get an already-loaded texture */
  get(url: string): TextureHandle | undefined {
    return this.textures.get(url);
  }

  // ── Static helpers ──

  /** Compute normalized UV coordinates from a frame definition */
  static computeUV(frame: FrameDef, texWidth: number, texHeight: number): FrameUV {
    return {
      u0: frame.x / texWidth,
      v0: frame.y / texHeight,
      u1: (frame.x + frame.width) / texWidth,
      v1: (frame.y + frame.height) / texHeight,
    };
  }

  /** Build a map of animation state → UV arrays from config */
  static buildFrameUVs(
    animations: { idle: FrameDef[]; walk: FrameDef[] },
    texWidth: number,
    texHeight: number,
  ): Map<string, FrameUV[]> {
    const map = new Map<string, FrameUV[]>();

    for (const state of ["idle", "walk"]) {
      const frames = animations[state as keyof typeof animations];
      const uvs = frames.map((def) => TextureManager.computeUV(def, texWidth, texHeight));
      map.set(state, uvs);
    }

    return map;
  }
}
