// Motion preference and site color palettes.
export const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const INK = 0x17202b, ORANGE = 0xe8590c;
export const PAL = {
  day:   { concrete:0xece6da, edge:0x1f4e8c, slab:0xd8d0c0, glass:0x9fc2e8, accent:ORANGE, gridA:0x1f4e8c, gridB:0xb9c4cf, shadow:.14 },
  night: { concrete:0x17365e, edge:0xcfe2ff, slab:0x1f4470, glass:0x78b4ed, accent:0xff6b2c, gridA:0x8cbcff, gridB:0x2a4a72, shadow:.4 },
};
