// Use declare global to ensure this is treated as a global augmentation
declare global {
  interface Window {
    __PIXI_DEVTOOLS__: any;
  }
}

// This empty export statement ensures the file is treated as a module,
// which is necessary for the declare global block to work correctly in all setups.
export {};
