import { bar, dot, sideLine, spread, type FishLook } from './fishLook';

/** The fish of Tasik Rimba, after the real species. */
export const LAKE_LOOKS: Record<string, FishLook> = {
  // Seluang: a small, slim rasbora with a dark line from gill to tail.
  sardine: {
    back: '#7d8a58', side: '#c9d0b6', belly: '#f6f6ec', fin: '#dcb878',
    top: [[0.45, 0.034], [0.36, 0.066], [0.22, 0.09], [0.06, 0.094], [-0.12, 0.074], [-0.25, 0.046], [-0.33, 0.036]],
    bottom: [[0.45, 0.032], [0.36, 0.062], [0.22, 0.092], [0.06, 0.098], [-0.12, 0.076], [-0.25, 0.042], [-0.33, 0.034]],
    eye: { x: 0.408, y: -0.008, size: 0.03 }, mouth: { x: 0.462, y: 0.006 }, gill: 0.31,
    tail: { shape: 'forked', long: 0.19, tall: 0.13, tip: '#8a6a45' },
    fins: [
      { on: 'back', from: 0.05, to: -0.05, edge: [[0.48, 0.115], [0.82, 0.075], [1.23, 0.03]] },
      { on: 'belly', from: -0.1, to: -0.2, edge: [[0.53, 0.075], [0.82, 0.045], [1.18, 0.02]] },
    ],
    sideFin: { x: 0.29, y: 0.045, long: 0.13, wide: 0.04, turn: 0.25 },
    bellyFin: { x: 0.08, long: 0.09, wide: 0.036 },
    scales: { size: 0.034, color: '#7f8a6a' },
    markings: (brush, body) => {
      sideLine(brush, body, 0.3, -0.36, 0.42, 0.012, '#e9d08a', 0.014);
      sideLine(brush, body, 0.3, -0.36, 0.5, 0.013, '#2f3b38', 0.026);
    },
  },

  // Lampam: a deep, silver barb with red fins.
  perch: {
    back: '#7f8f86', side: '#d3dad0', belly: '#fbf9f0', fin: '#e0563c',
    top: [[0.46, 0.036], [0.4, 0.075], [0.32, 0.125], [0.2, 0.19], [0.08, 0.215], [-0.06, 0.18], [-0.2, 0.1], [-0.33, 0.052]],
    bottom: [[0.46, 0.038], [0.38, 0.08], [0.26, 0.135], [0.1, 0.172], [-0.06, 0.16], [-0.2, 0.092], [-0.33, 0.05]],
    eye: { x: 0.4, y: -0.022, size: 0.031 }, mouth: { x: 0.455, y: 0.018 }, gill: 0.29,
    tail: { shape: 'forked', long: 0.21, tall: 0.175, tip: '#3a2a2a' },
    fins: [
      { on: 'back', from: 0.1, to: -0.06, edge: [[0.51, 0.15], [0.72, 0.085], [1.18, 0.035]], tip: '#3a2a2a' },
      { on: 'belly', from: -0.12, to: -0.22, edge: [[0.58, 0.115], [0.82, 0.06], [1.18, 0.025]] },
    ],
    sideFin: { x: 0.27, y: 0.07, long: 0.14, wide: 0.045, turn: 0.35, color: '#eda086' },
    bellyFin: { x: 0.1, long: 0.12, wide: 0.05 },
    scales: { size: 0.05, color: '#8a9a92' },
    whiskers: [{ x: 0.462, y: 0.03, long: 0.03, droop: 0.02 }],
  },

  // Puyu: a climbing perch, thick and olive, with fins of short spines.
  bluegill: {
    back: '#4f5532', side: '#8a8a52', belly: '#d9c98c', fin: '#6b6a3e',
    top: [[0.47, 0.05], [0.4, 0.092], [0.3, 0.126], [0.16, 0.148], [0, 0.146], [-0.16, 0.122], [-0.27, 0.088], [-0.33, 0.068]],
    bottom: [[0.47, 0.044], [0.4, 0.084], [0.3, 0.122], [0.16, 0.148], [0, 0.146], [-0.16, 0.12], [-0.27, 0.082], [-0.33, 0.066]],
    eye: { x: 0.41, y: -0.03, size: 0.031, color: '#e59a4a' }, mouth: { x: 0.43, y: 0.03 }, gill: 0.27,
    tail: { shape: 'round', long: 0.16, tall: 0.095 },
    fins: [
      { on: 'back', from: 0.22, to: -0.12, spines: 11, edge: [[0.05, 0.03], [0.3, 0.062], [0.9, 0.055], [1, 0.05]] },
      { on: 'back', from: -0.12, to: -0.29, edge: [[0.05, 0.06], [0.5, 0.088], [1.12, 0.05]] },
      { on: 'belly', from: -0.02, to: -0.16, spines: 6, edge: [[0.05, 0.03], [0.5, 0.05], [1, 0.045]] },
      { on: 'belly', from: -0.16, to: -0.29, edge: [[0.05, 0.05], [0.5, 0.078], [1.12, 0.045]] },
    ],
    sideFin: { x: 0.25, y: 0.045, long: 0.13, wide: 0.06, turn: 0.2 },
    bellyFin: { x: 0.18, long: 0.1, wide: 0.036 },
    scales: { size: 0.044, color: '#474a28' },
    markings: (brush, body) => {
      for (let i = 0; i < 7; i++) bar(brush, body, 0.18 - i * 0.075, 0.05, 0.8, 0.018, 'rgba(48, 52, 26, 0.4)');
      dot(brush, -0.3, 0, 0.026, '#2b2d1a');
      dot(brush, 0.262, -0.02, 0.016, '#2b2d1a');
    },
  },

  // Kalui: a giant gourami, tall as a plate, with a small mouth and a long thread under its chest.
  carp: {
    back: '#6d625c', side: '#b7a08d', belly: '#ecd6b8', fin: '#97806f',
    top: [[0.46, 0.046], [0.4, 0.1], [0.32, 0.17], [0.2, 0.236], [0.05, 0.262], [-0.1, 0.24], [-0.23, 0.168], [-0.33, 0.082]],
    bottom: [[0.46, 0.042], [0.4, 0.09], [0.3, 0.158], [0.16, 0.216], [0, 0.236], [-0.14, 0.21], [-0.25, 0.146], [-0.33, 0.078]],
    nose: -0.01, eye: { x: 0.395, y: -0.045, size: 0.029, color: '#e8b264' }, mouth: { x: 0.45, y: 0.012, lips: true }, gill: 0.25,
    tail: { shape: 'round', long: 0.16, tall: 0.12 },
    fins: [
      { on: 'back', from: 0.06, to: -0.12, spines: 9, edge: [[0.05, 0.025], [0.5, 0.055], [1, 0.075]] },
      { on: 'back', from: -0.12, to: -0.3, edge: [[0, 0.075], [0.6, 0.115], [1.2, 0.055]] },
      { on: 'belly', from: 0.1, to: -0.31, edge: [[0.05, 0.03], [0.4, 0.06], [0.8, 0.115], [1.08, 0.06]] },
    ],
    sideFin: { x: 0.22, y: 0.05, long: 0.17, wide: 0.07, turn: 0.15 },
    bellyFin: { x: 0.2, long: 0.33, wide: 0.012, turn: 0.6 },
    scales: { size: 0.056, color: '#5b4f49' },
    markings: (brush, body) => {
      for (let i = 0; i < 6; i++) bar(brush, body, 0.18 - i * 0.085, 0, 0.75, 0.016, 'rgba(70, 58, 52, 0.28)');
    },
  },

  // Tengas: a bronze mahseer, slimmer than the Kelah.
  trout: {
    back: '#5d6138', side: '#b0a266', belly: '#f1e6bd', fin: '#8f7a4c',
    top: [[0.46, 0.036], [0.38, 0.078], [0.26, 0.116], [0.1, 0.134], [-0.08, 0.112], [-0.22, 0.07], [-0.33, 0.046]],
    bottom: [[0.46, 0.036], [0.38, 0.07], [0.26, 0.102], [0.1, 0.122], [-0.08, 0.108], [-0.22, 0.066], [-0.33, 0.044]],
    nose: 0.008, eye: { x: 0.392, y: -0.022, size: 0.025 }, mouth: { x: 0.44, y: 0.035, lips: true }, gill: 0.27,
    tail: { shape: 'forked', long: 0.2, tall: 0.145 },
    fins: [
      { on: 'back', from: 0.1, to: -0.04, edge: [[0.48, 0.13], [0.72, 0.08], [1.18, 0.035]] },
      { on: 'belly', from: -0.14, to: -0.22, edge: [[0.68, 0.1], [0.97, 0.065], [1.23, 0.025]] },
    ],
    sideFin: { x: 0.25, y: 0.062, long: 0.13, wide: 0.05, turn: 0.3 },
    bellyFin: { x: 0.06, long: 0.1, wide: 0.046 },
    scales: { size: 0.056, color: '#6b6536' },
    whiskers: [{ x: 0.47, y: 0.03, long: 0.045, droop: 0.035 }, { x: 0.44, y: 0.042, long: 0.045, droop: 0.04 }],
  },

  // Sebarau: a hampala barb. A strong hunter with a big mouth and one black bar.
  'largemouth-bass': {
    back: '#6d8068', side: '#cdd5bd', belly: '#f7f6ea', fin: '#dd6a3c',
    top: [[0.46, 0.034], [0.38, 0.07], [0.26, 0.112], [0.1, 0.138], [-0.06, 0.122], [-0.2, 0.078], [-0.33, 0.048]],
    bottom: [[0.46, 0.048], [0.38, 0.082], [0.26, 0.112], [0.1, 0.13], [-0.06, 0.116], [-0.2, 0.074], [-0.33, 0.046]],
    eye: { x: 0.4, y: -0.022, size: 0.026 }, mouth: { x: 0.405, y: 0.036 }, gill: 0.265,
    tail: { shape: 'forked', long: 0.21, tall: 0.155, tip: '#2a2626' },
    fins: [
      { on: 'back', from: 0.08, to: -0.05, edge: [[0.48, 0.135], [0.72, 0.08], [1.18, 0.035]], tip: '#2a2626' },
      { on: 'belly', from: -0.13, to: -0.22, edge: [[0.58, 0.095], [0.92, 0.05], [1.18, 0.022]] },
    ],
    sideFin: { x: 0.245, y: 0.06, long: 0.13, wide: 0.045, turn: 0.3, color: '#eea583' },
    bellyFin: { x: 0.07, long: 0.11, wide: 0.046 },
    scales: { size: 0.05, color: '#84937c' },
    markings: (brush, body) => {
      bar(brush, body, 0.015, 0, 0.78, 0.034, '#232d2a', 0.01);
      dot(brush, 0.375, 0.055, 0.009, 'rgba(35, 45, 42, 0.7)');
    },
  },

  // Patin: a smooth river catfish with a flat head and a high fin like a shark's.
  catfish: {
    back: '#4b5c6c', side: '#93a2ac', belly: '#f7f6f1', fin: '#5f6d78',
    top: [[0.47, 0.026], [0.4, 0.05], [0.3, 0.088], [0.16, 0.122], [0, 0.118], [-0.16, 0.078], [-0.27, 0.046], [-0.33, 0.038]],
    bottom: [[0.47, 0.036], [0.4, 0.066], [0.3, 0.1], [0.16, 0.134], [0.02, 0.134], [-0.14, 0.09], [-0.26, 0.046], [-0.33, 0.036]],
    nose: 0.016, eye: { x: 0.405, y: 0.014, size: 0.024 }, mouth: { x: 0.435, y: 0.04 }, gill: 0.29,
    tail: { shape: 'forked', long: 0.22, tall: 0.16 },
    fins: [
      { on: 'back', from: 0.2, to: 0.11, edge: [[0.68, 0.15], [0.97, 0.085], [1.38, 0.03]] },
      { on: 'back', from: -0.2, to: -0.24, edge: [[0.5, 0.032], [1.5, 0.026]] },
      { on: 'belly', from: -0.04, to: -0.28, edge: [[0.08, 0.075], [0.4, 0.062], [1.04, 0.022]] },
    ],
    sideFin: { x: 0.27, y: 0.07, long: 0.15, wide: 0.045, turn: 0.3 },
    bellyFin: { x: 0.03, long: 0.08, wide: 0.034 },
    whiskers: [{ x: 0.46, y: 0.022, long: 0.08, droop: 0.03 }, { x: 0.44, y: 0.046, long: 0.055, droop: 0.045 }],
    markings: (brush, body) => sideLine(brush, body, 0.26, -0.33, 0.36, 0.01, 'rgba(240, 246, 248, 0.45)', 0.014),
  },

  // Toman: a giant snakehead. Long as a log, with a flat head and a wide, toothy mouth.
  pike: {
    back: '#27363f', side: '#4c6470', belly: '#ece8d8', fin: '#2f424c',
    top: [[0.48, 0.028], [0.42, 0.046], [0.32, 0.066], [0.18, 0.084], [0, 0.088], [-0.18, 0.076], [-0.33, 0.052]],
    bottom: [[0.48, 0.034], [0.42, 0.056], [0.32, 0.076], [0.18, 0.088], [0, 0.09], [-0.18, 0.074], [-0.33, 0.05]],
    eye: { x: 0.42, y: -0.018, size: 0.02, color: '#d98f4a' }, mouth: { x: 0.375, y: 0.028, teeth: true }, gill: 0.235,
    tail: { shape: 'round', long: 0.17, tall: 0.082 },
    fins: [
      { on: 'back', from: 0.18, to: -0.3, edge: [[0.03, 0.04], [0.2, 0.058], [0.85, 0.068], [1.06, 0.036]] },
      { on: 'belly', from: -0.02, to: -0.3, edge: [[0.04, 0.038], [0.3, 0.05], [0.85, 0.058], [1.08, 0.03]] },
    ],
    sideFin: { x: 0.215, y: 0.025, long: 0.12, wide: 0.062, turn: 0.2 },
    bellyFin: { x: 0.14, long: 0.075, wide: 0.032 },
    scales: { size: 0.032, color: '#1c2930' },
    markings: (brush, body) => {
      for (let i = 0; i < 9; i++) {
        const x = 0.2 - i * 0.063;
        const y = (body.top(x) + body.bottom(x)) / 2;
        brush.ellipse(x, y + 0.004, 0.03, 0.021 + 0.007 * (i % 2), '#141d22');
        brush.ellipse(x - 0.03, y + 0.036, 0.018, 0.013, 'rgba(20, 29, 34, 0.75)');
      }
      for (let i = 0; i < 24; i++) dot(brush, 0.22 - i * 0.024, body.top(0.22 - i * 0.024) * (0.35 + spread(i) * 0.45), 0.004, 'rgba(206, 224, 220, 0.6)');
      sideLine(brush, body, 0.42, 0.22, 0.42, 0.01, '#141d22', 0.018);
    },
  },

  // Tapah: a huge flat-headed catfish with a long mouth, long whiskers and a fin along its whole belly.
  sturgeon: {
    back: '#4b5247', side: '#8b9184', belly: '#e6e3d2', fin: '#5d6459',
    top: [[0.48, 0.026], [0.42, 0.046], [0.32, 0.066], [0.2, 0.09], [0.06, 0.098], [-0.1, 0.08], [-0.24, 0.05], [-0.33, 0.03]],
    bottom: [[0.48, 0.038], [0.42, 0.074], [0.32, 0.116], [0.2, 0.142], [0.08, 0.134], [-0.08, 0.09], [-0.22, 0.05], [-0.33, 0.028]],
    nose: -0.012, eye: { x: 0.385, y: -0.012, size: 0.016 }, mouth: { x: 0.345, y: 0.026, teeth: true }, gill: 0.235,
    tail: { shape: 'forked', long: 0.17, tall: 0.1 },
    fins: [
      { on: 'back', from: 0.13, to: 0.085, edge: [[0.4, 0.082], [1, 0.05], [1.5, 0.015]] },
      { on: 'belly', from: 0.07, to: -0.32, edge: [[0.03, 0.055], [0.25, 0.075], [0.8, 0.066], [1.02, 0.03]] },
    ],
    sideFin: { x: 0.225, y: 0.06, long: 0.12, wide: 0.052, turn: 0.35 },
    bellyFin: { x: 0.11, long: 0.05, wide: 0.028 },
    whiskers: [{ x: 0.455, y: 0, long: 0.3, droop: 0.13 }, { x: 0.42, y: 0.062, long: 0.07, droop: 0.05 }],
    markings: (brush, body) => {
      for (let i = 0; i < 16; i++) {
        const x = 0.2 - i * 0.034;
        brush.ellipse(x, body.top(x) * (0.15 + spread(i + 30) * 0.7), 0.017 + spread(i) * 0.014, 0.01, 'rgba(50, 56, 46, 0.35)');
      }
    },
  },

  // Kelah: the king of the river. Golden, with scales as big as coins, thick lips and red fins.
  'golden-koi': {
    back: '#8f6a24', side: '#dba63c', belly: '#fbe9b4', fin: '#d9512f',
    top: [[0.465, 0.038], [0.39, 0.082], [0.28, 0.13], [0.12, 0.16], [-0.04, 0.142], [-0.18, 0.092], [-0.33, 0.054]],
    bottom: [[0.465, 0.04], [0.39, 0.08], [0.28, 0.116], [0.12, 0.142], [-0.04, 0.132], [-0.18, 0.086], [-0.33, 0.052]],
    nose: 0.01, eye: { x: 0.392, y: -0.026, size: 0.026 }, mouth: { x: 0.435, y: 0.042, lips: true }, gill: 0.265,
    tail: { shape: 'forked', long: 0.22, tall: 0.17 },
    fins: [
      { on: 'back', from: 0.12, to: -0.03, edge: [[0.48, 0.15], [0.72, 0.09], [1.18, 0.04]] },
      { on: 'belly', from: -0.14, to: -0.23, edge: [[0.68, 0.12], [0.97, 0.075], [1.23, 0.025]] },
    ],
    sideFin: { x: 0.245, y: 0.072, long: 0.14, wide: 0.055, turn: 0.3 },
    bellyFin: { x: 0.06, long: 0.115, wide: 0.052 },
    scales: { size: 0.066, color: '#96631c' },
    whiskers: [{ x: 0.475, y: 0.034, long: 0.05, droop: 0.045 }, { x: 0.44, y: 0.05, long: 0.05, droop: 0.05 }],
  },

  // Sepat siam: a flat, oval gourami with slanted stripes and long feelers.
  sepat: {
    back: '#5f6a4c', side: '#a9ad85', belly: '#dedcb8', fin: '#8a8a5c',
    top: [[0.46, 0.03], [0.4, 0.065], [0.3, 0.108], [0.15, 0.142], [-0.02, 0.14], [-0.18, 0.105], [-0.33, 0.06]],
    bottom: [[0.46, 0.036], [0.4, 0.075], [0.3, 0.12], [0.15, 0.152], [-0.02, 0.148], [-0.18, 0.108], [-0.33, 0.058]],
    nose: -0.012, eye: { x: 0.405, y: -0.016, size: 0.028, color: '#e0a04a' }, mouth: { x: 0.46, y: 0.004 }, gill: 0.29,
    tail: { shape: 'forked', long: 0.13, tall: 0.1 },
    fins: [
      { on: 'back', from: 0.02, to: -0.15, edge: [[0.15, 0.045], [0.65, 0.1], [1.25, 0.05]] },
      { on: 'belly', from: 0.2, to: -0.32, edge: [[0.05, 0.03], [0.5, 0.05], [0.92, 0.075], [1.04, 0.04]] },
    ],
    sideFin: { x: 0.265, y: 0.03, long: 0.14, wide: 0.045, turn: 0.15 },
    bellyFin: { x: 0.22, long: 0.4, wide: 0.01, turn: 0.42 },
    scales: { size: 0.03, color: '#5d6446' },
    markings: (brush, body) => {
      for (let i = 0; i < 11; i++) bar(brush, body, 0.24 - i * 0.052, 0.06, 0.94, 0.011, 'rgba(56, 62, 38, 0.4)', 0.035);
      for (let i = 0; i < 9; i++) brush.ellipse(0.27 - i * 0.068, 0.002 + 0.006 * (i % 2), 0.03, 0.013, 'rgba(38, 42, 28, 0.75)');
    },
  },

  // Tilapia: a thick, grey fish with a long spiny fin and faint bars.
  tilapia: {
    back: '#565c58', side: '#98a198', belly: '#e6e2d2', fin: '#6f736c',
    top: [[0.46, 0.045], [0.39, 0.1], [0.28, 0.155], [0.12, 0.18], [-0.05, 0.16], [-0.2, 0.1], [-0.33, 0.062]],
    bottom: [[0.46, 0.042], [0.38, 0.085], [0.24, 0.125], [0.06, 0.138], [-0.1, 0.115], [-0.22, 0.08], [-0.33, 0.056]],
    eye: { x: 0.385, y: -0.036, size: 0.027, color: '#d9b06a' }, mouth: { x: 0.445, y: 0.024, lips: true }, gill: 0.255,
    tail: { shape: 'straight', long: 0.15, tall: 0.115, tip: '#a8584a' },
    fins: [
      { on: 'back', from: 0.24, to: -0.1, spines: 14, edge: [[0.05, 0.035], [0.3, 0.06], [1, 0.065]], tip: '#a8584a' },
      { on: 'back', from: -0.1, to: -0.25, edge: [[0.05, 0.065], [0.8, 0.105], [1.5, 0.03]] },
      { on: 'belly', from: -0.06, to: -0.22, edge: [[0.1, 0.05], [0.8, 0.09], [1.45, 0.025]] },
    ],
    sideFin: { x: 0.24, y: 0.035, long: 0.2, wide: 0.05, turn: 0.18 },
    bellyFin: { x: 0.18, long: 0.13, wide: 0.045 },
    scales: { size: 0.046, color: '#5c645e' },
    markings: (brush, body) => {
      for (let i = 0; i < 8; i++) bar(brush, body, 0.19 - i * 0.066, 0.02, 0.8, 0.022, 'rgba(44, 50, 48, 0.32)');
    },
  },

  // Haruan: the striped snakehead of the rice fields.
  haruan: {
    back: '#3a3522', side: '#786c46', belly: '#ece3c6', fin: '#51482e',
    top: [[0.48, 0.026], [0.41, 0.044], [0.3, 0.064], [0.16, 0.08], [0, 0.084], [-0.18, 0.072], [-0.33, 0.05]],
    bottom: [[0.48, 0.032], [0.41, 0.054], [0.3, 0.074], [0.16, 0.084], [0, 0.084], [-0.18, 0.07], [-0.33, 0.048]],
    eye: { x: 0.415, y: -0.018, size: 0.019, color: '#d9a04a' }, mouth: { x: 0.385, y: 0.026, teeth: true }, gill: 0.235,
    tail: { shape: 'round', long: 0.16, tall: 0.08 },
    fins: [
      { on: 'back', from: 0.18, to: -0.3, edge: [[0.03, 0.036], [0.3, 0.05], [0.85, 0.056], [1.06, 0.03]] },
      { on: 'belly', from: 0, to: -0.3, edge: [[0.04, 0.032], [0.3, 0.042], [0.85, 0.048], [1.08, 0.026]] },
    ],
    sideFin: { x: 0.215, y: 0.022, long: 0.12, wide: 0.058, turn: 0.2 },
    bellyFin: { x: 0.14, long: 0.075, wide: 0.03 },
    scales: { size: 0.036, color: '#443c26' },
    markings: (brush, body) => {
      for (let i = 0; i < 11; i++) {
        bar(brush, body, 0.21 - i * 0.05, 0.05, 0.46, 0.016, 'rgba(36, 30, 18, 0.55)', -0.018);
        bar(brush, body, 0.2 - i * 0.05, 0.48, 0.9, 0.015, 'rgba(36, 30, 18, 0.6)', 0.02);
      }
    },
  },

  // Keli: a walking catfish. Dark and slippery, with fins along its whole body and eight whiskers.
  keli: {
    back: '#383430', side: '#625a50', belly: '#cfc5b2', fin: '#453f39',
    top: [[0.48, 0.028], [0.4, 0.054], [0.28, 0.074], [0.1, 0.078], [-0.1, 0.065], [-0.25, 0.045], [-0.33, 0.034]],
    bottom: [[0.48, 0.036], [0.4, 0.064], [0.28, 0.092], [0.1, 0.1], [-0.1, 0.075], [-0.25, 0.045], [-0.33, 0.032]],
    nose: 0.006, eye: { x: 0.41, y: -0.014, size: 0.013 }, mouth: { x: 0.435, y: 0.03 }, gill: 0.25,
    tail: { shape: 'round', long: 0.13, tall: 0.066 },
    fins: [
      { on: 'back', from: 0.2, to: -0.31, edge: [[0.04, 0.036], [0.5, 0.044], [0.94, 0.04], [1.03, 0.018]] },
      { on: 'belly', from: 0.02, to: -0.31, edge: [[0.05, 0.032], [0.5, 0.04], [0.92, 0.036], [1.04, 0.016]] },
    ],
    sideFin: { x: 0.235, y: 0.05, long: 0.11, wide: 0.05, turn: 0.35 },
    bellyFin: { x: 0.09, long: 0.06, wide: 0.03 },
    whiskers: [
      { x: 0.47, y: -0.012, long: 0.14, droop: -0.05 }, { x: 0.475, y: 0.014, long: 0.24, droop: 0.08 },
      { x: 0.455, y: 0.036, long: 0.17, droop: 0.075 }, { x: 0.435, y: 0.046, long: 0.1, droop: 0.06 },
    ],
    markings: (brush, body) => {
      for (let i = 0; i < 7; i++) {
        for (let d = 0; d < 4; d++) dot(brush, 0.16 - i * 0.066, body.top(0.16 - i * 0.066) * (0.7 - d * 0.42), 0.0036, 'rgba(226, 216, 196, 0.6)');
      }
    },
  },

  // Baung: a brown river catfish with very long whiskers and a long, soft fin near its tail.
  baung: {
    back: '#5b4f3c', side: '#a39272', belly: '#f1ead6', fin: '#6d5f4a',
    top: [[0.48, 0.022], [0.4, 0.048], [0.3, 0.078], [0.18, 0.1], [0, 0.094], [-0.18, 0.06], [-0.33, 0.034]],
    bottom: [[0.48, 0.034], [0.4, 0.062], [0.28, 0.084], [0.1, 0.092], [-0.1, 0.07], [-0.24, 0.044], [-0.33, 0.032]],
    nose: 0.012, eye: { x: 0.405, y: -0.012, size: 0.021 }, mouth: { x: 0.42, y: 0.034 }, gill: 0.265,
    tail: { shape: 'forked', long: 0.22, tall: 0.15, tip: '#8c3c30' },
    fins: [
      { on: 'back', from: 0.2, to: 0.08, edge: [[0.5, 0.115], [0.8, 0.085], [1.25, 0.03]] },
      { on: 'back', from: 0.03, to: -0.26, edge: [[0.2, 0.024], [0.7, 0.045], [1.05, 0.02]] },
      { on: 'belly', from: -0.11, to: -0.22, edge: [[0.55, 0.065], [0.85, 0.045], [1.25, 0.015]] },
    ],
    sideFin: { x: 0.25, y: 0.05, long: 0.14, wide: 0.042, turn: 0.35 },
    bellyFin: { x: 0.02, long: 0.08, wide: 0.036 },
    whiskers: [{ x: 0.47, y: 0.006, long: 0.42, droop: 0.075 }, { x: 0.45, y: 0.034, long: 0.16, droop: 0.06 }],
    markings: (brush) => dot(brush, 0.235, -0.03, 0.013, 'rgba(48, 38, 28, 0.6)'),
  },

  // Belida: a silver featherback with a humped back and one long fin that ripples under it.
  belida: {
    back: '#667066', side: '#c2c9c0', belly: '#f0f2ec', fin: '#8b9288',
    top: [[0.47, 0.02], [0.4, 0.042], [0.32, 0.088], [0.22, 0.145], [0.08, 0.155], [-0.08, 0.11], [-0.22, 0.055], [-0.33, 0.02]],
    bottom: [[0.47, 0.034], [0.4, 0.062], [0.28, 0.092], [0.12, 0.106], [-0.05, 0.09], [-0.2, 0.052], [-0.33, 0.02]],
    nose: 0.012, eye: { x: 0.415, y: -0.004, size: 0.024 }, mouth: { x: 0.375, y: 0.036 }, gill: 0.29,
    tail: { shape: 'round', long: 0.075, tall: 0.034 },
    fins: [
      { on: 'back', from: 0.05, to: 0.01, edge: [[0.5, 0.075], [1.3, 0.085], [2, 0.03]] },
      { on: 'belly', from: 0.17, to: -0.335, edge: [[0.04, 0.045], [0.4, 0.072], [0.85, 0.056], [1.02, 0.012]] },
    ],
    sideFin: { x: 0.27, y: 0.04, long: 0.14, wide: 0.05, turn: 0.2 },
    scales: { size: 0.02, color: '#7d877c' },
    markings: (brush, body) => {
      for (let i = 0; i < 6; i++) {
        const x = 0.02 - i * 0.052;
        dot(brush, x, body.bottom(x) * 0.42, 0.019 - i * 0.0012, 'rgba(250, 252, 246, 0.9)');
        dot(brush, x, body.bottom(x) * 0.42, 0.0125 - i * 0.0008, '#1f2624');
      }
    },
  },

  // Jelawat: a big, silver-green river barb with red fins below.
  jelawat: {
    back: '#4f6a62', side: '#bccfbe', belly: '#f8f7ea', fin: '#cf4434',
    top: [[0.46, 0.036], [0.38, 0.076], [0.26, 0.112], [0.1, 0.132], [-0.08, 0.11], [-0.22, 0.068], [-0.33, 0.046]],
    bottom: [[0.46, 0.038], [0.38, 0.076], [0.26, 0.11], [0.1, 0.128], [-0.08, 0.108], [-0.22, 0.066], [-0.33, 0.044]],
    nose: 0.012, eye: { x: 0.4, y: -0.012, size: 0.025 }, mouth: { x: 0.45, y: 0.03 }, gill: 0.28,
    tail: { shape: 'forked', long: 0.21, tall: 0.155, color: '#66786f', tip: '#38463f' },
    fins: [
      { on: 'back', from: 0.09, to: -0.05, edge: [[0.48, 0.125], [0.74, 0.08], [1.2, 0.035]], color: '#66786f' },
      { on: 'belly', from: -0.13, to: -0.22, edge: [[0.6, 0.1], [0.9, 0.058], [1.2, 0.025]] },
    ],
    sideFin: { x: 0.26, y: 0.055, long: 0.13, wide: 0.046, turn: 0.3 },
    bellyFin: { x: 0.07, long: 0.11, wide: 0.05 },
    scales: { size: 0.05, color: '#587066' },
  },

  // Temoleh: a giant barb, pale gold with dark lines from head to tail.
  temoleh: {
    back: '#7a673a', side: '#e2cb88', belly: '#fcf4d8', fin: '#d58468',
    top: [[0.465, 0.04], [0.39, 0.09], [0.28, 0.14], [0.12, 0.165], [-0.04, 0.146], [-0.18, 0.096], [-0.33, 0.058]],
    bottom: [[0.465, 0.042], [0.39, 0.084], [0.28, 0.122], [0.12, 0.144], [-0.04, 0.132], [-0.18, 0.088], [-0.33, 0.056]],
    nose: 0.014, eye: { x: 0.385, y: -0.022, size: 0.024, color: '#e8a04a' }, mouth: { x: 0.44, y: 0.044, lips: true }, gill: 0.255,
    tail: { shape: 'forked', long: 0.21, tall: 0.165 },
    fins: [
      { on: 'back', from: 0.13, to: -0.03, edge: [[0.45, 0.14], [0.72, 0.09], [1.2, 0.04]] },
      { on: 'belly', from: -0.14, to: -0.23, edge: [[0.65, 0.105], [0.95, 0.065], [1.25, 0.025]] },
    ],
    sideFin: { x: 0.235, y: 0.072, long: 0.14, wide: 0.052, turn: 0.3 },
    bellyFin: { x: 0.06, long: 0.11, wide: 0.05 },
    scales: { size: 0.06, color: '#a4884c' },
    whiskers: [{ x: 0.455, y: 0.05, long: 0.035, droop: 0.03 }],
    markings: (brush, body) => {
      for (let i = 0; i < 6; i++) sideLine(brush, body, 0.25, -0.35, 0.12 + i * 0.115, 0.0125, 'rgba(84, 62, 30, 0.72)', 0.008);
    },
  },

  // Kelisa: the golden arowana, a dragon with scales like coins and a mouth that points up.
  kelisa: {
    back: '#80501c', side: '#eab23a', belly: '#ffe7a0', fin: '#b23c28',
    top: [[0.47, 0.034], [0.38, 0.058], [0.25, 0.077], [0.05, 0.088], [-0.12, 0.082], [-0.24, 0.058], [-0.33, 0.038]],
    bottom: [[0.475, 0.046], [0.4, 0.096], [0.28, 0.122], [0.1, 0.13], [-0.08, 0.112], [-0.22, 0.07], [-0.33, 0.038]],
    nose: -0.02, eye: { x: 0.405, y: -0.014, size: 0.028, color: '#e8582e' }, mouth: { x: 0.405, y: 0.05 }, gill: 0.255,
    tail: { shape: 'round', long: 0.15, tall: 0.095 },
    fins: [
      { on: 'back', from: -0.11, to: -0.27, edge: [[0.2, 0.05], [0.7, 0.088], [1.2, 0.04]] },
      { on: 'belly', from: -0.05, to: -0.28, edge: [[0.1, 0.05], [0.7, 0.098], [1.15, 0.045]] },
    ],
    sideFin: { x: 0.235, y: 0.075, long: 0.21, wide: 0.056, turn: 0.5 },
    bellyFin: { x: 0.04, long: 0.11, wide: 0.034 },
    scales: { size: 0.088, color: '#9c4a1a' },
    whiskers: [{ x: 0.49, y: 0.006, long: 0.05, droop: 0.05 }, { x: 0.482, y: 0.022, long: 0.045, droop: 0.045 }],
  },
};
