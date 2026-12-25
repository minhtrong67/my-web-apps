// M3 baseline + Material color set, used as seed colors. null = site default.
export const SEEDS: [string, string | null][] = [
  ['Default', null], ['Baseline', '#6750a4'], ['Red', '#f44336'], ['Pink', '#e91e63'], ['Purple', '#9c27b0'], ['Deep purple', '#673ab7'], ['Indigo', '#3f51b5'],
  ['Blue', '#2196f3'], ['Light blue', '#03a9f4'], ['Cyan', '#00bcd4'], ['Teal', '#009688'], ['Green', '#4caf50'], ['Light green', '#8bc34a'], ['Lime', '#cddc39'],
  ['Yellow', '#ffeb3b'], ['Amber', '#ffc107'], ['Orange', '#ff9800'], ['Deep orange', '#ff5722'], ['Brown', '#795548'], ['Grey', '#9e9e9e'], ['Blue grey', '#607d8b'],
];
export const VARIANTS = ['tonal', 'neutral', 'vibrant', 'expressive', 'fidelity', 'content', 'monochrome', 'rainbow', 'fruitsalad'] as const;
// Windows 11 accent colors.
export const WIN = ('ffb900 ff8c00 f7630c ca5010 da3b01 ef6950 d13438 ff4343 e74856 e81123 ea005e c30052 e3008c bf0077 c239b3 9a0089 ' +
  '0078d4 0063b1 8e8cd8 6b69d6 8764b8 744da9 b146c2 881798 0099bc 2d7d9a 00b7c3 038387 00b294 018574 00cc6a 10893e ' +
  '7a7574 5d5a58 68768a 515c6b 567c73 486860 498205 107c10 767676 4c4a48 69797e 4a5459 647c64 525e54 847545 7e735f').split(' ').map((h) => `#${h}`);
