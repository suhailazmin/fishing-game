import { bar, dot, sideLine, spots, spread, type FishLook } from './fishLook';

/** The fish of Kelong Laut, after the real species. */
export const ICE_LOOKS: Record<string, FishLook> = {
  // Cencaru: a torpedo scad. Round and hard, with armour plates along its tail.
  herring: {
    back: '#3f727c', side: '#abc2bd', belly: '#f8f7ee', fin: '#a39a5c',
    top: [[0.465, 0.032], [0.38, 0.066], [0.26, 0.096], [0.1, 0.11], [-0.06, 0.096], [-0.2, 0.05], [-0.33, 0.02]],
    bottom: [[0.465, 0.034], [0.38, 0.068], [0.26, 0.098], [0.1, 0.112], [-0.06, 0.096], [-0.2, 0.05], [-0.33, 0.02]],
    eye: { x: 0.395, y: -0.012, size: 0.031 }, mouth: { x: 0.435, y: 0.022 }, gill: 0.26,
    tail: { shape: 'forked', long: 0.2, tall: 0.155, tip: '#4a4a32' },
    fins: [
      { on: 'back', from: 0.18, to: 0.07, spines: 7, edge: [[0.1, 0.055], [0.45, 0.07], [1, 0.015]] },
      { on: 'back', from: 0.05, to: -0.14, edge: [[0.1, 0.075], [0.35, 0.036], [1.02, 0.018]] },
      { on: 'belly', from: -0.01, to: -0.14, edge: [[0.45, 0.065], [0.67, 0.032], [1.1, 0.018]] },
    ],
    finlets: 7,
    sideFin: { x: 0.25, y: 0.02, long: 0.22, wide: 0.036, turn: 0.18 },
    bellyFin: { x: 0.18, long: 0.08, wide: 0.032, color: '#ece8d2' },
    markings: (brush) => {
      dot(brush, 0.255, -0.036, 0.016, '#15292e');
      for (let i = 0; i < 13; i++) {
        const x = 0.03 - i * 0.028;
        const size = 0.011 + Math.sin((i / 12) * Math.PI) * 0.011;
        brush.polygon([[x + 0.02, -size], [x - 0.012, 0], [x + 0.02, size]], i % 2 ? '#8ea9a6' : '#cbd8d2');
        brush.line({ x: x + 0.02, y: -size }, { x: x - 0.012, y: 0 }, 0.0035, 'rgba(40, 70, 76, 0.6)');
      }
    },
  },

  // Kerapu: a grouper. Thick, with a huge mouth, a round tail and orange spots all over.
  cod: {
    back: '#5d4836', side: '#a08362', belly: '#ddcaa8', fin: '#7a5f47',
    top: [[0.47, 0.042], [0.4, 0.082], [0.3, 0.126], [0.16, 0.158], [0, 0.158], [-0.16, 0.122], [-0.26, 0.086], [-0.33, 0.07]],
    bottom: [[0.48, 0.05], [0.41, 0.098], [0.3, 0.14], [0.16, 0.162], [0, 0.152], [-0.16, 0.112], [-0.26, 0.078], [-0.33, 0.066]],
    nose: 0.012, eye: { x: 0.385, y: -0.044, size: 0.025, color: '#d99a4c' }, mouth: { x: 0.35, y: 0.058, lips: true }, gill: 0.21,
    tail: { shape: 'round', long: 0.18, tall: 0.115 },
    fins: [
      { on: 'back', from: 0.23, to: -0.08, spines: 11, edge: [[0.05, 0.035], [0.25, 0.072], [0.7, 0.062], [1, 0.05]] },
      { on: 'back', from: -0.08, to: -0.27, edge: [[0.02, 0.055], [0.55, 0.095], [1.14, 0.05]] },
      { on: 'belly', from: -0.1, to: -0.24, edge: [[0.12, 0.06], [0.6, 0.092], [1.2, 0.045]] },
    ],
    sideFin: { x: 0.2, y: 0.05, long: 0.16, wide: 0.1, turn: 0.25 },
    bellyFin: { x: 0.17, long: 0.11, wide: 0.05 },
    scales: { size: 0.026, color: '#6b543f' },
    markings: (brush, body) => {
      for (const [i, x] of [0.16, 0.05, -0.07, -0.18, -0.29].entries()) bar(brush, body, x, 0, 0.92, 0.045, 'rgba(62, 44, 32, 0.4)', i % 2 ? 0.02 : 0.03);
      for (let i = 0; i < 85; i++) {
        const x = 0.45 - spread(i) * 0.79;
        const y = body.top(x) + (body.bottom(x) - body.top(x)) * (0.06 + spread(i + 200) * 0.84);
        dot(brush, x, y, 0.0055 + spread(i + 400) * 0.0035, '#c8622e');
      }
    },
  },

  // Siakap: a barramundi. The head dips before a high back, and the tail is round.
  'arctic-char': {
    back: '#5f6d5c', side: '#c0c6b2', belly: '#faf7ea', fin: '#5a5a4e',
    top: [[0.46, 0.028], [0.39, 0.048], [0.31, 0.078], [0.21, 0.138], [0.09, 0.166], [-0.06, 0.15], [-0.2, 0.094], [-0.33, 0.062]],
    bottom: [[0.47, 0.046], [0.39, 0.08], [0.28, 0.112], [0.12, 0.13], [-0.04, 0.122], [-0.2, 0.08], [-0.33, 0.058]],
    nose: 0.01, eye: { x: 0.39, y: -0.016, size: 0.024, color: '#e6b454' }, mouth: { x: 0.36, y: 0.046 }, gill: 0.235,
    tail: { shape: 'round', long: 0.18, tall: 0.115 },
    fins: [
      { on: 'back', from: 0.17, to: 0, spines: 7, edge: [[0.08, 0.045], [0.35, 0.112], [0.65, 0.08], [1, 0.02]] },
      { on: 'back', from: -0.02, to: -0.2, edge: [[0.08, 0.07], [0.45, 0.092], [1.12, 0.04]] },
      { on: 'belly', from: -0.11, to: -0.21, edge: [[0.2, 0.07], [0.6, 0.082], [1.2, 0.035]] },
    ],
    sideFin: { x: 0.22, y: 0.045, long: 0.12, wide: 0.055, turn: 0.25 },
    bellyFin: { x: 0.14, long: 0.11, wide: 0.048 },
    scales: { size: 0.046, color: '#85907c' },
  },

  // Gerepoh: a giant trevally. Silver and tall, with a steep forehead and fins like blades.
  wolffish: {
    back: '#4d5f6a', side: '#b3c1c5', belly: '#f7f8f4', fin: '#3b474e',
    top: [[0.475, 0.07], [0.43, 0.136], [0.34, 0.194], [0.2, 0.224], [0.04, 0.206], [-0.12, 0.138], [-0.25, 0.054], [-0.33, 0.026]],
    bottom: [[0.47, 0.05], [0.4, 0.096], [0.28, 0.144], [0.12, 0.172], [-0.02, 0.164], [-0.15, 0.108], [-0.26, 0.046], [-0.33, 0.024]],
    nose: 0.016, eye: { x: 0.4, y: -0.052, size: 0.029 }, mouth: { x: 0.405, y: 0.052, lips: true }, gill: 0.25,
    tail: { shape: 'crescent', long: 0.21, tall: 0.2 },
    fins: [
      { on: 'back', from: 0.2, to: 0.09, spines: 6, edge: [[0.1, 0.035], [0.5, 0.055], [1, 0.012]] },
      { on: 'back', from: 0.06, to: -0.27, edge: [[0.12, 0.145], [0.24, 0.055], [0.5, 0.03], [1.02, 0.018]] },
      { on: 'belly', from: -0.02, to: -0.27, edge: [[0.18, 0.13], [0.32, 0.05], [0.6, 0.028], [1.02, 0.018]] },
    ],
    sideFin: { x: 0.245, y: 0.04, long: 0.29, wide: 0.044, turn: 0.28 },
    bellyFin: { x: 0.18, long: 0.09, wide: 0.036 },
    markings: (brush, body) => {
      for (let i = 0; i < 40; i++) {
        const x = 0.22 - spread(i + 50) * 0.42;
        dot(brush, x, body.top(x) * (0.05 + spread(i + 90) * 0.85), 0.0028, 'rgba(30, 40, 46, 0.6)');
      }
      for (let i = 0; i < 9; i++) brush.polygon([[-0.1 - i * 0.026, -0.011], [-0.13 - i * 0.026, 0], [-0.1 - i * 0.026, 0.011]], i % 2 ? '#5b6b74' : '#46555d');
    },
  },

  // Jerung harimau: a tiger shark. A blunt, square head and stripes that fade towards the belly.
  'greenland-shark': {
    back: '#4f6266', side: '#8d9c9b', belly: '#f3f2ea', fin: '#566a6e',
    top: [[0.47, 0.034], [0.4, 0.058], [0.28, 0.082], [0.12, 0.098], [-0.04, 0.084], [-0.2, 0.046], [-0.33, 0.026]],
    bottom: [[0.48, 0.03], [0.41, 0.05], [0.28, 0.072], [0.12, 0.084], [-0.04, 0.07], [-0.2, 0.036], [-0.33, 0.022]],
    nose: -0.002, eye: { x: 0.42, y: -0.012, size: 0.015, color: '#cfd6cf' }, mouth: { x: 0.375, y: 0.05, teeth: true }, gill: 0.27,
    tail: { shape: 'shark', long: 0.24, tall: 0.24 },
    fins: [
      { on: 'back', from: 0.16, to: 0, edge: [[0.3, 0.06], [0.72, 0.135], [0.84, 0.13], [0.86, 0.07], [1.1, 0.018]] },
      { on: 'back', from: -0.2, to: -0.25, edge: [[0.5, 0.026], [1, 0.045], [1.3, 0.015]] },
      { on: 'belly', from: -0.19, to: -0.24, edge: [[0.5, 0.024], [1, 0.044], [1.3, 0.014]] },
    ],
    sideFin: { x: 0.2, y: 0.046, long: 0.21, wide: 0.075, turn: 0.72 },
    bellyFin: { x: -0.07, long: 0.07, wide: 0.036 },
    isShark: true,
    markings: (brush, body) => {
      for (let i = 0; i < 13; i++) bar(brush, body, 0.18 - i * 0.041, 0, 0.62 - 0.1 * (i % 3), 0.0125, 'rgba(34, 48, 52, 0.62)', 0.004);
    },
  },

  // Kekek: a small ponyfish, flat and shiny, with a mouth that stretches like a tube.
  kekek: {
    back: '#83948c', side: '#d5ddd8', belly: '#fafaf5', fin: '#d6c65c',
    top: [[0.465, 0.042], [0.39, 0.1], [0.28, 0.152], [0.12, 0.176], [-0.05, 0.15], [-0.2, 0.08], [-0.33, 0.026]],
    bottom: [[0.465, 0.046], [0.39, 0.112], [0.28, 0.17], [0.12, 0.196], [-0.05, 0.165], [-0.2, 0.084], [-0.33, 0.026]],
    nose: 0.006, eye: { x: 0.395, y: -0.028, size: 0.036 }, mouth: { x: 0.462, y: 0.028, lips: true }, gill: 0.27,
    tail: { shape: 'forked', long: 0.18, tall: 0.14 },
    fins: [
      { on: 'back', from: 0.17, to: -0.27, spines: 16, edge: [[0.06, 0.065], [0.25, 0.05], [1, 0.025]] },
      { on: 'belly', from: 0.05, to: -0.27, spines: 12, edge: [[0.06, 0.055], [0.25, 0.04], [1, 0.022]] },
    ],
    sideFin: { x: 0.255, y: 0.03, long: 0.14, wide: 0.044, turn: 0.2 },
    bellyFin: { x: 0.21, long: 0.07, wide: 0.03 },
    markings: (brush, body) => {
      for (let i = 0; i < 13; i++) bar(brush, body, 0.21 - i * 0.036, 0.03, 0.36, 0.006, 'rgba(70, 92, 88, 0.5)', 0.008 * (i % 2 ? 1 : -1));
      dot(brush, 0.2, body.top(0.2) * 0.98, 0.022, 'rgba(110, 84, 50, 0.6)');
    },
  },

  // Delah: a blue fusilier with a yellow back and tail. It swims in big groups.
  delah: {
    back: '#2a7db4', side: '#8accea', belly: '#fdf1ee', fin: '#9fc6da',
    top: [[0.46, 0.034], [0.38, 0.072], [0.26, 0.1], [0.1, 0.11], [-0.08, 0.09], [-0.22, 0.054], [-0.33, 0.03]],
    bottom: [[0.46, 0.036], [0.38, 0.072], [0.26, 0.102], [0.1, 0.114], [-0.08, 0.092], [-0.22, 0.054], [-0.33, 0.03]],
    eye: { x: 0.4, y: -0.014, size: 0.029 }, mouth: { x: 0.455, y: 0.014 }, gill: 0.28,
    tail: { shape: 'forked', long: 0.22, tall: 0.165, color: '#f2c62c' },
    fins: [
      { on: 'back', from: 0.2, to: -0.24, edge: [[0.06, 0.035], [0.3, 0.055], [1.04, 0.022]], color: '#ecc84a' },
      { on: 'belly', from: -0.06, to: -0.23, edge: [[0.12, 0.048], [0.4, 0.036], [1.06, 0.016]] },
    ],
    sideFin: { x: 0.265, y: 0.026, long: 0.15, wide: 0.036, turn: 0.2 },
    bellyFin: { x: 0.18, long: 0.09, wide: 0.034 },
    scales: { size: 0.03, color: '#3c84b0' },
    markings: (brush, body) => sideLine(brush, body, 0.24, -0.36, 0.1, 0.02, '#f2c62c', 0.052),
  },

  // Buntal: a pufferfish, half blown up, with tiny prickles on its belly.
  buntal: {
    back: '#56632f', side: '#bdb679', belly: '#fdfaef', fin: '#c9b45a',
    top: [[0.47, 0.05], [0.4, 0.094], [0.28, 0.13], [0.1, 0.138], [-0.08, 0.106], [-0.22, 0.06], [-0.33, 0.038]],
    bottom: [[0.47, 0.046], [0.41, 0.12], [0.29, 0.205], [0.12, 0.23], [-0.04, 0.18], [-0.18, 0.085], [-0.33, 0.036]],
    nose: 0.006, eye: { x: 0.375, y: -0.045, size: 0.036, color: '#e8b03a' }, mouth: { x: 0.468, y: 0.02, lips: true }, gill: 0.235,
    tail: { shape: 'round', long: 0.15, tall: 0.075 },
    fins: [
      { on: 'back', from: -0.14, to: -0.21, edge: [[0.3, 0.075], [0.95, 0.075], [1.2, 0.02]] },
      { on: 'belly', from: -0.15, to: -0.21, edge: [[0.3, 0.065], [0.95, 0.065], [1.2, 0.02]] },
    ],
    sideFin: { x: 0.2, y: 0.02, long: 0.1, wide: 0.1, turn: 0.05 },
    markings: (brush, body) => {
      spots(brush, body, 42, 0.4, 0.0125, 'rgba(38, 44, 20, 0.7)', 0.4);
      for (let i = 0; i < 60; i++) {
        const x = 0.36 - spread(i + 3) * 0.5;
        const y = body.bottom(x) * (0.35 + spread(i + 77) * 0.6);
        brush.line({ x, y }, { x: x - 0.012, y: y + 0.005 }, 0.0035, 'rgba(110, 100, 64, 0.55)');
      }
    },
  },

  // Selangat: a gizzard shad with a dark spot and one long thread on its back.
  selangat: {
    back: '#48756e', side: '#c8d5cd', belly: '#fbfaf2', fin: '#d0bd68',
    top: [[0.465, 0.036], [0.38, 0.086], [0.26, 0.134], [0.1, 0.152], [-0.06, 0.128], [-0.2, 0.078], [-0.33, 0.038]],
    bottom: [[0.465, 0.042], [0.38, 0.1], [0.26, 0.156], [0.1, 0.178], [-0.06, 0.146], [-0.2, 0.084], [-0.33, 0.036]],
    nose: -0.006, eye: { x: 0.4, y: -0.016, size: 0.029 }, mouth: { x: 0.458, y: 0.016 }, gill: 0.28,
    tail: { shape: 'forked', long: 0.2, tall: 0.16 },
    threads: [[-0.05, -0.15, -0.24, -0.14]],
    fins: [
      { on: 'back', from: 0.08, to: -0.05, edge: [[0.45, 0.1], [0.75, 0.065], [1.2, 0.025]] },
      { on: 'belly', from: -0.1, to: -0.26, edge: [[0.15, 0.04], [0.5, 0.028], [1.05, 0.014]] },
    ],
    sideFin: { x: 0.265, y: 0.06, long: 0.13, wide: 0.038, turn: 0.25 },
    bellyFin: { x: 0.08, long: 0.06, wide: 0.026 },
    scales: { size: 0.036, color: '#73938a' },
    markings: (brush, body) => {
      dot(brush, 0.225, -0.035, 0.021, '#1d3a38');
      for (let i = 0; i < 4; i++) sideLine(brush, body, 0.24, -0.3, 0.1 + i * 0.075, 0.007, 'rgba(36, 74, 70, 0.5)');
    },
  },

  // Timah: a hairtail. A silver ribbon that ends in a thread, with teeth like needles.
  timah: {
    back: '#7890a4', side: '#d6e1e9', belly: '#f4f8fa', fin: '#b4c4bc',
    top: [[0.47, 0.02], [0.4, 0.04], [0.28, 0.052], [0.05, 0.052], [-0.15, 0.034], [-0.33, 0.012]],
    bottom: [[0.475, 0.026], [0.4, 0.044], [0.28, 0.054], [0.05, 0.052], [-0.15, 0.034], [-0.33, 0.012]],
    nose: 0.004, eye: { x: 0.4, y: -0.012, size: 0.021 }, mouth: { x: 0.4, y: 0.02, teeth: true }, gill: 0.285,
    tail: { shape: 'point', long: 0.32, tall: 0.01, color: '#a8b9c6' },
    fins: [{ on: 'back', from: 0.36, to: -0.33, edge: [[0.03, 0.022], [0.25, 0.04], [0.75, 0.034], [1, 0.006]] }],
    sideFin: { x: 0.265, y: 0.014, long: 0.08, wide: 0.026, turn: -0.15 },
    markings: (brush, body) => sideLine(brush, body, 0.28, -0.34, 0.58, 0.02, 'rgba(255, 255, 255, 0.7)', 0.006),
  },

  // Bawal hitam: a black pomfret, dark bronze and as wide as a tray.
  'bawal-hitam': {
    back: '#35322f', side: '#77695b', belly: '#aa9b88', fin: '#3b3632',
    top: [[0.47, 0.056], [0.41, 0.118], [0.3, 0.18], [0.16, 0.214], [0, 0.196], [-0.15, 0.124], [-0.26, 0.05], [-0.33, 0.026]],
    bottom: [[0.47, 0.052], [0.4, 0.12], [0.28, 0.188], [0.14, 0.22], [-0.02, 0.2], [-0.16, 0.122], [-0.26, 0.05], [-0.33, 0.026]],
    eye: { x: 0.4, y: -0.024, size: 0.024 }, mouth: { x: 0.45, y: 0.024 }, gill: 0.275,
    tail: { shape: 'forked', long: 0.2, tall: 0.18 },
    fins: [
      { on: 'back', from: 0.1, to: -0.27, edge: [[0.22, 0.1], [0.45, 0.065], [1.02, 0.018]] },
      { on: 'belly', from: 0.08, to: -0.27, edge: [[0.22, 0.095], [0.45, 0.06], [1.02, 0.018]] },
    ],
    sideFin: { x: 0.255, y: 0.03, long: 0.26, wide: 0.05, turn: 0.18, color: '#4a423b' },
    scales: { size: 0.026, color: '#40372f' },
    markings: (brush) => {
      for (let i = 0; i < 6; i++) brush.polygon([[-0.19 - i * 0.024, -0.01], [-0.216 - i * 0.024, 0], [-0.19 - i * 0.024, 0.01]], '#2c2825');
    },
  },

  // Kaci: a sweetlips with thick lips and brown freckles.
  kaci: {
    back: '#74746a', side: '#c4c2b0', belly: '#f3efe2', fin: '#c6a03e',
    top: [[0.465, 0.056], [0.4, 0.118], [0.3, 0.17], [0.16, 0.19], [0, 0.174], [-0.15, 0.124], [-0.26, 0.076], [-0.33, 0.056]],
    bottom: [[0.465, 0.05], [0.38, 0.086], [0.26, 0.118], [0.1, 0.13], [-0.06, 0.116], [-0.2, 0.078], [-0.33, 0.052]],
    nose: 0.022, eye: { x: 0.385, y: -0.046, size: 0.028, color: '#e6b84a' }, mouth: { x: 0.44, y: 0.046, lips: true }, gill: 0.245,
    tail: { shape: 'straight', long: 0.17, tall: 0.12 },
    fins: [
      { on: 'back', from: 0.22, to: -0.05, spines: 11, edge: [[0.05, 0.035], [0.35, 0.075], [1, 0.045]] },
      { on: 'back', from: -0.05, to: -0.26, edge: [[0.03, 0.048], [0.6, 0.07], [1.1, 0.03]] },
      { on: 'belly', from: -0.11, to: -0.21, edge: [[0.25, 0.08], [0.7, 0.07], [1.2, 0.025]] },
    ],
    sideFin: { x: 0.23, y: 0.04, long: 0.18, wide: 0.05, turn: 0.22 },
    bellyFin: { x: 0.18, long: 0.12, wide: 0.046 },
    scales: { size: 0.034, color: '#8c8a78' },
    markings: (brush, body) => spots(brush, body, 75, 0.7, 0.0085, 'rgba(92, 60, 30, 0.8)', 0.3),
  },

  // Ebek: a diamond trevally. Shiny as a mirror, with long threads that trail behind it.
  ebek: {
    back: '#5f8796', side: '#cfdee2', belly: '#f9fbf9', fin: '#7f98a0',
    top: [[0.482, 0.075], [0.435, 0.16], [0.32, 0.226], [0.16, 0.236], [-0.02, 0.17], [-0.18, 0.076], [-0.27, 0.036], [-0.33, 0.022]],
    bottom: [[0.47, 0.066], [0.39, 0.14], [0.27, 0.198], [0.13, 0.214], [-0.02, 0.164], [-0.18, 0.072], [-0.27, 0.034], [-0.33, 0.02]],
    nose: 0.022, eye: { x: 0.4, y: -0.036, size: 0.029 }, mouth: { x: 0.435, y: 0.054 }, gill: 0.27,
    tail: { shape: 'forked', long: 0.22, tall: 0.19 },
    threads: [
      [0.06, -0.26, -0.5, -0.33], [0.04, -0.25, -0.42, -0.27], [0.02, -0.24, -0.34, -0.23],
      [0.05, 0.24, -0.46, 0.33], [0.03, 0.235, -0.36, 0.27],
    ],
    fins: [
      { on: 'back', from: 0.12, to: -0.27, edge: [[0.14, 0.05], [0.3, 0.04], [0.6, 0.024], [1.02, 0.012]] },
      { on: 'belly', from: 0.09, to: -0.27, edge: [[0.14, 0.05], [0.3, 0.038], [0.6, 0.024], [1.02, 0.012]] },
    ],
    sideFin: { x: 0.255, y: 0.035, long: 0.25, wide: 0.042, turn: 0.25 },
    bellyFin: { x: 0.2, long: 0.1, wide: 0.03 },
    markings: (brush, body) => {
      for (let i = 0; i < 5; i++) bar(brush, body, 0.2 - i * 0.085, 0, 0.5, 0.022, 'rgba(70, 116, 134, 0.3)', 0.012);
    },
  },

  // Sebelah: a flatfish that lies on the sand. Its name means "one side": both eyes are on the same one.
  sebelah: {
    back: '#7d6444', side: '#a08358', belly: '#927650', fin: '#7a6242',
    top: [[0.47, 0.055], [0.38, 0.13], [0.22, 0.182], [0.04, 0.186], [-0.14, 0.136], [-0.27, 0.066], [-0.33, 0.044]],
    bottom: [[0.47, 0.062], [0.38, 0.132], [0.22, 0.178], [0.04, 0.182], [-0.14, 0.134], [-0.27, 0.066], [-0.33, 0.044]],
    nose: 0.012, eye: { x: 0.39, y: -0.022, size: 0.021 }, secondEye: { x: 0.375, y: -0.082 }, mouth: { x: 0.415, y: 0.052, teeth: true }, gill: 0.265,
    tail: { shape: 'round', long: 0.14, tall: 0.085 },
    fins: [
      { on: 'back', from: 0.4, to: -0.29, edge: [[0.04, 0.03], [0.5, 0.058], [0.95, 0.03], [1.02, 0.012]] },
      { on: 'belly', from: 0.27, to: -0.29, edge: [[0.05, 0.03], [0.5, 0.058], [0.95, 0.03], [1.02, 0.012]] },
    ],
    sideFin: { x: 0.24, y: 0.02, long: 0.11, wide: 0.044, turn: 0.1 },
    scales: { size: 0.022, color: '#6c5434' },
    markings: (brush, body) => {
      spots(brush, body, 16, 0.92, 0.024, 'rgba(70, 50, 28, 0.42)', 0.28);
      spots(brush, body, 38, 0.95, 0.007, 'rgba(226, 204, 158, 0.75)', 0.36);
    },
  },

  // Haruan tasik: a cobia. It looks like a shark from far away, with a pale stripe on each side.
  'haruan-tasik': {
    back: '#3d2f28', side: '#6f5a4c', belly: '#f1ece0', fin: '#382c27',
    top: [[0.48, 0.024], [0.4, 0.048], [0.26, 0.078], [0.08, 0.092], [-0.1, 0.076], [-0.24, 0.044], [-0.33, 0.026]],
    bottom: [[0.485, 0.032], [0.4, 0.056], [0.26, 0.08], [0.08, 0.094], [-0.1, 0.078], [-0.24, 0.044], [-0.33, 0.026]],
    nose: 0.006, eye: { x: 0.405, y: -0.002, size: 0.018 }, mouth: { x: 0.415, y: 0.026 }, gill: 0.255,
    tail: { shape: 'crescent', long: 0.21, tall: 0.175 },
    fins: [
      { on: 'back', from: 0.18, to: 0.05, spines: 7, edge: [[0.1, 0.018], [0.5, 0.022], [1, 0.016]] },
      { on: 'back', from: 0.03, to: -0.27, edge: [[0.25, 0.1], [0.42, 0.05], [1.02, 0.018]] },
      { on: 'belly', from: -0.04, to: -0.27, edge: [[0.25, 0.08], [0.45, 0.042], [1.02, 0.016]] },
    ],
    sideFin: { x: 0.24, y: 0.04, long: 0.18, wide: 0.05, turn: 0.35 },
    bellyFin: { x: 0.17, long: 0.09, wide: 0.034 },
    markings: (brush, body) => {
      sideLine(brush, body, 0.41, -0.35, 0.33, 0.012, 'rgba(226, 212, 190, 0.85)', 0.012);
      sideLine(brush, body, 0.41, -0.35, 0.5, 0.024, 'rgba(48, 34, 28, 0.85)', 0.02);
    },
  },

  // Pisang-pisang: a rainbow runner, slim and fast, with blue and yellow lines.
  'pisang-pisang': {
    back: '#1f5c74', side: '#a9ccd0', belly: '#fbfaf2', fin: '#c9b448',
    top: [[0.475, 0.022], [0.38, 0.056], [0.24, 0.088], [0.08, 0.098], [-0.1, 0.078], [-0.23, 0.04], [-0.33, 0.02]],
    bottom: [[0.475, 0.026], [0.38, 0.06], [0.24, 0.092], [0.08, 0.1], [-0.1, 0.078], [-0.23, 0.04], [-0.33, 0.02]],
    eye: { x: 0.4, y: -0.008, size: 0.021 }, mouth: { x: 0.445, y: 0.016 }, gill: 0.275,
    tail: { shape: 'forked', long: 0.24, tall: 0.18 },
    fins: [
      { on: 'back', from: 0.17, to: 0.07, spines: 6, edge: [[0.1, 0.035], [0.5, 0.048], [1, 0.012]] },
      { on: 'back', from: 0.04, to: -0.21, edge: [[0.14, 0.07], [0.32, 0.034], [1.02, 0.014]] },
      { on: 'belly', from: -0.04, to: -0.21, edge: [[0.18, 0.055], [0.4, 0.028], [1.02, 0.014]] },
    ],
    finlets: 2,
    sideFin: { x: 0.26, y: 0.03, long: 0.1, wide: 0.032, turn: 0.2 },
    bellyFin: { x: 0.17, long: 0.06, wide: 0.026 },
    markings: (brush, body) => {
      sideLine(brush, body, 0.44, -0.35, 0.34, 0.012, '#5fc4e6', 0.008);
      sideLine(brush, body, 0.3, -0.35, 0.45, 0.022, '#e9cf52', 0.014);
      sideLine(brush, body, 0.44, -0.35, 0.57, 0.012, '#5fc4e6', 0.008);
    },
  },

  // Kerapu tikus: a humpback grouper. A tiny face, a high back and black polka dots.
  'kerapu-tikus': {
    back: '#a3a79d', side: '#dcdfd5', belly: '#f7f6ee', fin: '#b9bcb0',
    top: [[0.475, 0.026], [0.41, 0.046], [0.33, 0.084], [0.22, 0.158], [0.08, 0.192], [-0.08, 0.17], [-0.22, 0.106], [-0.33, 0.07]],
    bottom: [[0.475, 0.04], [0.4, 0.08], [0.28, 0.118], [0.12, 0.138], [-0.04, 0.13], [-0.2, 0.09], [-0.33, 0.066]],
    nose: 0.012, eye: { x: 0.4, y: -0.014, size: 0.022, color: '#d9b45a' }, mouth: { x: 0.405, y: 0.042, lips: true }, gill: 0.24,
    tail: { shape: 'round', long: 0.18, tall: 0.115 },
    fins: [
      { on: 'back', from: 0.19, to: -0.05, spines: 10, edge: [[0.05, 0.035], [0.5, 0.055], [1, 0.07]] },
      { on: 'back', from: -0.05, to: -0.26, edge: [[0.02, 0.072], [0.55, 0.115], [1.14, 0.05]] },
      { on: 'belly', from: -0.09, to: -0.23, edge: [[0.12, 0.06], [0.6, 0.1], [1.2, 0.045]] },
    ],
    sideFin: { x: 0.215, y: 0.05, long: 0.16, wide: 0.09, turn: 0.25 },
    bellyFin: { x: 0.17, long: 0.12, wide: 0.05 },
    markings: (brush, body) => {
      for (let row = 0; row < 5; row++) {
        for (let i = 0; i < 10; i++) {
          const x = 0.42 - i * 0.078 - (row % 2) * 0.039;
          if (x > -0.32) dot(brush, x, body.top(x) + (body.bottom(x) - body.top(x)) * (0.12 + row * 0.18), 0.0125 + spread(i + row * 11) * 0.004, '#23262a');
        }
      }
    },
  },

  // Kertang: the giant grouper, as heavy as a motorbike. Dark, with yellow blotches.
  kertang: {
    back: '#35352c', side: '#7d7455', belly: '#c4b88f', fin: '#8d7a34',
    top: [[0.475, 0.044], [0.4, 0.092], [0.3, 0.142], [0.16, 0.178], [0, 0.178], [-0.16, 0.138], [-0.26, 0.098], [-0.33, 0.08]],
    bottom: [[0.485, 0.056], [0.41, 0.112], [0.3, 0.158], [0.16, 0.184], [0, 0.174], [-0.16, 0.128], [-0.26, 0.09], [-0.33, 0.076]],
    nose: 0.012, eye: { x: 0.385, y: -0.048, size: 0.019, color: '#c9a04a' }, mouth: { x: 0.335, y: 0.068, lips: true }, gill: 0.195,
    tail: { shape: 'round', long: 0.17, tall: 0.12 },
    fins: [
      { on: 'back', from: 0.21, to: -0.08, spines: 11, edge: [[0.05, 0.03], [0.3, 0.05], [1, 0.045]] },
      { on: 'back', from: -0.08, to: -0.27, edge: [[0.02, 0.05], [0.55, 0.092], [1.14, 0.05]] },
      { on: 'belly', from: -0.1, to: -0.24, edge: [[0.12, 0.06], [0.6, 0.09], [1.2, 0.045]] },
    ],
    sideFin: { x: 0.185, y: 0.06, long: 0.15, wide: 0.1, turn: 0.25 },
    bellyFin: { x: 0.15, long: 0.1, wide: 0.05 },
    scales: { size: 0.026, color: '#4a4534' },
    markings: (brush, body) => {
      spots(brush, body, 26, 0.85, 0.032, 'rgba(38, 36, 28, 0.5)', 0.3);
      spots(brush, body, 40, 0.9, 0.011, 'rgba(222, 194, 96, 0.6)', 0.42);
    },
  },

  // Jerung tukul: a hammerhead shark.
  'jerung-tukul': {
    back: '#5d6358', side: '#98a093', belly: '#f4f3ea', fin: '#656c60',
    top: [[0.47, 0.022], [0.4, 0.05], [0.28, 0.078], [0.12, 0.096], [-0.04, 0.082], [-0.2, 0.046], [-0.33, 0.026]],
    bottom: [[0.47, 0.022], [0.4, 0.046], [0.28, 0.066], [0.12, 0.08], [-0.04, 0.066], [-0.2, 0.036], [-0.33, 0.022]],
    eye: { x: 0.447, y: 0.122, size: 0.014, color: '#dfe2d4' }, mouth: { x: 0.36, y: 0.046 }, gill: 0.27,
    tail: { shape: 'shark', long: 0.25, tall: 0.25 },
    fins: [
      { on: 'back', from: 0.18, to: 0.04, edge: [[0.35, 0.1], [0.85, 0.215], [1, 0.2], [0.98, 0.09], [1.15, 0.02]] },
      { on: 'back', from: -0.19, to: -0.25, edge: [[0.5, 0.032], [1, 0.055], [1.4, 0.015]] },
      { on: 'belly', from: -0.18, to: -0.24, edge: [[0.5, 0.032], [1, 0.055], [1.4, 0.014]] },
    ],
    sideFin: { x: 0.2, y: 0.044, long: 0.19, wide: 0.07, turn: 0.75 },
    bellyFin: { x: -0.06, long: 0.08, wide: 0.038 },
    isShark: true,
    hammer: true,
  },
};
