import { bar, dot, sideLine, spots, type FishLook } from './fishLook';

/** The fish of Jeti Kampung, after the real species. */
export const REEF_LOOKS: Record<string, FishLook> = {
  // Selar kuning: a small scad with a bright yellow stripe and tail.
  clownfish: {
    back: '#4f8798', side: '#c4dade', belly: '#fbfbf5', fin: '#e9c95c',
    top: [[0.46, 0.036], [0.38, 0.076], [0.26, 0.114], [0.1, 0.13], [-0.06, 0.106], [-0.2, 0.054], [-0.33, 0.024]],
    bottom: [[0.46, 0.038], [0.38, 0.078], [0.26, 0.118], [0.1, 0.136], [-0.06, 0.108], [-0.2, 0.054], [-0.33, 0.024]],
    eye: { x: 0.4, y: -0.014, size: 0.034 }, mouth: { x: 0.45, y: 0.016 }, gill: 0.28,
    tail: { shape: 'forked', long: 0.2, tall: 0.15, color: '#f0bd2a' },
    fins: [
      { on: 'back', from: 0.18, to: 0.07, spines: 6, edge: [[0.1, 0.06], [0.45, 0.085], [1, 0.02]] },
      { on: 'back', from: 0.06, to: -0.28, edge: [[0.08, 0.085], [0.25, 0.045], [1.02, 0.02]] },
      { on: 'belly', from: 0, to: -0.28, edge: [[0.08, 0.075], [0.28, 0.04], [1.02, 0.02]] },
    ],
    sideFin: { x: 0.27, y: 0.03, long: 0.2, wide: 0.036, turn: 0.22 },
    bellyFin: { x: 0.18, long: 0.08, wide: 0.034, color: '#f6f3e4' },
    markings: (brush, body) => {
      sideLine(brush, body, 0.37, -0.36, 0.37, 0.028, '#f2be22', 0.022);
      dot(brush, 0.275, -0.035, 0.015, '#22343c');
      for (let i = 0; i < 9; i++) brush.polygon([[-0.13 - i * 0.022, -0.008], [-0.155 - i * 0.022, 0], [-0.13 - i * 0.022, 0.008]], 'rgba(70, 110, 120, 0.55)');
    },
  },

  // Kembung: a short, round mackerel with dark spots and two fins on its back.
  'blue-tang': {
    back: '#2f7f8c', side: '#b9d5d2', belly: '#fbfaf3', fin: '#8f9a78',
    top: [[0.46, 0.032], [0.38, 0.07], [0.26, 0.112], [0.1, 0.132], [-0.06, 0.112], [-0.2, 0.058], [-0.33, 0.02]],
    bottom: [[0.46, 0.036], [0.38, 0.078], [0.26, 0.122], [0.1, 0.142], [-0.06, 0.116], [-0.2, 0.058], [-0.33, 0.02]],
    eye: { x: 0.392, y: -0.014, size: 0.029 }, mouth: { x: 0.405, y: 0.028 }, gill: 0.255,
    tail: { shape: 'forked', long: 0.19, tall: 0.155, color: '#b9a94e', tip: '#5b5a34' },
    fins: [
      { on: 'back', from: 0.17, to: 0.04, spines: 8, edge: [[0.08, 0.075], [0.4, 0.07], [1, 0.012]] },
      { on: 'back', from: -0.02, to: -0.12, edge: [[0.53, 0.055], [0.82, 0.032], [1.18, 0.015]] },
      { on: 'belly', from: -0.02, to: -0.12, edge: [[0.53, 0.05], [0.82, 0.03], [1.18, 0.015]], color: '#d9d8c2' },
    ],
    finlets: 5,
    sideFin: { x: 0.24, y: 0.015, long: 0.12, wide: 0.036, turn: 0.15 },
    bellyFin: { x: 0.16, long: 0.075, wide: 0.032, color: '#e9e6d2' },
    markings: (brush, body) => {
      sideLine(brush, body, 0.25, -0.33, 0.33, 0.009, '#d2b956', 0.012);
      sideLine(brush, body, 0.25, -0.3, 0.46, 0.006, 'rgba(210, 185, 86, 0.6)', 0.008);
      for (let i = 0; i < 9; i++) {
        const x = 0.2 - i * 0.048;
        dot(brush, x, body.top(x) * 0.72, 0.0095, '#123f4c');
        if (i % 2 === 0) dot(brush, x - 0.02, body.top(x) * 0.44, 0.008, '#123f4c');
      }
      dot(brush, 0.225, 0.035, 0.013, '#1d3c44');
    },
  },

  // Jenahak: a golden snapper with a dark mark below the rear of its back fin.
  parrotfish: {
    back: '#8c5138', side: '#d69c70', belly: '#fae6d0', fin: '#c4623f',
    top: [[0.46, 0.05], [0.39, 0.11], [0.3, 0.17], [0.18, 0.2], [0.02, 0.192], [-0.14, 0.146], [-0.25, 0.088], [-0.33, 0.062]],
    bottom: [[0.46, 0.05], [0.38, 0.09], [0.26, 0.128], [0.1, 0.14], [-0.06, 0.128], [-0.2, 0.086], [-0.33, 0.058]],
    nose: 0.02, eye: { x: 0.375, y: -0.05, size: 0.029, color: '#e0893e' }, mouth: { x: 0.4, y: 0.05, teeth: true }, gill: 0.235,
    tail: { shape: 'straight', long: 0.18, tall: 0.135 },
    fins: [
      { on: 'back', from: 0.24, to: -0.08, spines: 10, edge: [[0.05, 0.04], [0.3, 0.09], [0.6, 0.075], [1, 0.05]] },
      { on: 'back', from: -0.08, to: -0.25, edge: [[0.03, 0.055], [0.55, 0.085], [1.12, 0.035]] },
      { on: 'belly', from: -0.1, to: -0.22, edge: [[0.2, 0.085], [0.65, 0.082], [1.15, 0.03]] },
    ],
    sideFin: { x: 0.22, y: 0.045, long: 0.2, wide: 0.055, turn: 0.25 },
    bellyFin: { x: 0.18, long: 0.13, wide: 0.05 },
    scales: { size: 0.042, color: '#9a5c3c' },
    markings: (brush) => brush.ellipse(-0.115, -0.07, 0.042, 0.03, 'rgba(48, 30, 28, 0.82)'),
  },

  // Alu-alu: a barracuda. A long arrow with a jutting jaw and teeth.
  barracuda: {
    back: '#4a6a76', side: '#a9bfc3', belly: '#f5f6f1', fin: '#4f646c',
    top: [[0.48, 0.012], [0.4, 0.03], [0.28, 0.052], [0.12, 0.068], [-0.06, 0.066], [-0.2, 0.05], [-0.33, 0.034]],
    bottom: [[0.49, 0.022], [0.4, 0.042], [0.28, 0.056], [0.12, 0.068], [-0.06, 0.066], [-0.2, 0.048], [-0.33, 0.032]],
    nose: 0.012, eye: { x: 0.355, y: -0.012, size: 0.021 }, mouth: { x: 0.38, y: 0.014, teeth: true }, gill: 0.235,
    tail: { shape: 'forked', long: 0.19, tall: 0.13, tip: '#28383e' },
    fins: [
      { on: 'back', from: 0.1, to: 0.02, spines: 5, edge: [[0.1, 0.055], [0.4, 0.06], [1, 0.012]] },
      { on: 'back', from: -0.14, to: -0.23, edge: [[0.53, 0.085], [0.82, 0.045], [1.23, 0.02]] },
      { on: 'belly', from: -0.14, to: -0.23, edge: [[0.53, 0.08], [0.82, 0.042], [1.23, 0.02]] },
    ],
    sideFin: { x: 0.22, y: 0.02, long: 0.09, wide: 0.032, turn: 0.2 },
    bellyFin: { x: 0.12, long: 0.065, wide: 0.028 },
    scales: { size: 0.024, color: '#7b959c' },
    markings: (brush, body) => {
      for (let i = 0; i < 15; i++) bar(brush, body, 0.19 - i * 0.034, 0, 0.52, 0.008, 'rgba(38, 60, 70, 0.6)', 0.006);
      for (const [x, y] of [[-0.12, 0.034], [-0.17, 0.028], [-0.2, 0.034], [-0.24, 0.02], [-0.04, 0.042]] as const) brush.ellipse(x, y, 0.011, 0.007, '#26343a');
    },
  },

  // Tenggiri: a Spanish mackerel. Fast and slim, with thin wavy bars and a crescent tail.
  'mahi-mahi': {
    back: '#3a6480', side: '#b4c6ce', belly: '#f8f8f4', fin: '#40586a',
    top: [[0.47, 0.022], [0.4, 0.048], [0.28, 0.08], [0.12, 0.098], [-0.04, 0.09], [-0.18, 0.054], [-0.28, 0.024], [-0.33, 0.016]],
    bottom: [[0.47, 0.026], [0.4, 0.054], [0.28, 0.084], [0.12, 0.1], [-0.04, 0.092], [-0.18, 0.054], [-0.28, 0.024], [-0.33, 0.016]],
    eye: { x: 0.385, y: -0.014, size: 0.022 }, mouth: { x: 0.385, y: 0.024, teeth: true }, gill: 0.255,
    tail: { shape: 'crescent', long: 0.2, tall: 0.18 },
    fins: [
      { on: 'back', from: 0.2, to: -0.02, spines: 13, edge: [[0.05, 0.05], [0.3, 0.052], [1, 0.02]] },
      { on: 'back', from: -0.03, to: -0.12, edge: [[0.68, 0.09], [0.92, 0.04], [1.23, 0.018]] },
      { on: 'belly', from: -0.04, to: -0.13, edge: [[0.68, 0.085], [0.92, 0.038], [1.23, 0.018]] },
    ],
    finlets: 7,
    sideFin: { x: 0.24, y: 0.01, long: 0.12, wide: 0.036, turn: 0.15 },
    bellyFin: { x: 0.18, long: 0.05, wide: 0.022 },
    markings: (brush, body) => {
      for (let i = 0; i < 19; i++) {
        const x = 0.22 - i * 0.027;
        const high = body.bottom(x) - body.top(x);
        const start = body.top(x) + high * 0.24;
        const end = body.top(x) + high * (0.74 + 0.08 * (i % 2));
        const middle = (start + end) / 2;
        brush.curve({ x, y: start }, { x: x + 0.012, y: (start + middle) / 2 }, { x: x - 0.002, y: middle }, 0.0075, 'rgba(48, 78, 98, 0.75)');
        brush.curve({ x: x - 0.002, y: middle }, { x: x - 0.014, y: (end + middle) / 2 }, { x, y: end }, 0.0075, 'rgba(48, 78, 98, 0.75)');
      }
    },
  },

  // Layaran: a sailfish, with a tall spotted sail and a sword for a nose.
  sailfish: {
    back: '#1f3f78', side: '#7f9fc0', belly: '#f1f5f5', fin: '#2f4f9a',
    top: [[0.44, 0.022], [0.38, 0.044], [0.28, 0.074], [0.14, 0.086], [-0.02, 0.076], [-0.18, 0.044], [-0.28, 0.022], [-0.33, 0.017]],
    bottom: [[0.44, 0.022], [0.38, 0.044], [0.28, 0.072], [0.14, 0.084], [-0.02, 0.074], [-0.18, 0.042], [-0.28, 0.022], [-0.33, 0.017]],
    eye: { x: 0.365, y: -0.01, size: 0.022 }, mouth: { x: 0.36, y: 0.018 }, gill: 0.24,
    tail: { shape: 'crescent', long: 0.2, tall: 0.2 },
    fins: [
      { on: 'back', from: 0.27, to: -0.16, edge: [[0.02, 0.1], [0.12, 0.15], [0.4, 0.22], [0.66, 0.245], [0.86, 0.19], [1.02, 0.06]] },
      { on: 'back', from: -0.21, to: -0.26, edge: [[0.4, 0.034], [1.4, 0.022]] },
      { on: 'belly', from: -0.06, to: -0.15, edge: [[0.68, 0.075], [0.92, 0.035], [1.18, 0.015]] },
      { on: 'belly', from: -0.21, to: -0.26, edge: [[0.4, 0.032], [1.4, 0.02]] },
    ],
    sideFin: { x: 0.22, y: 0.035, long: 0.15, wide: 0.034, turn: 0.2 },
    bellyFin: { x: 0.2, long: 0.22, wide: 0.012, turn: 0.45 },
    bill: 0.15,
    markings: (brush, body) => {
      for (let i = 0; i < 11; i++) {
        const x = 0.2 - i * 0.042;
        for (let d = 0; d < 4; d++) dot(brush, x, body.top(x) + (body.bottom(x) - body.top(x)) * (0.14 + d * 0.14), 0.005, 'rgba(178, 214, 244, 0.85)');
      }
    },
  },

  // Bilis: a tiny anchovy with a bright silver stripe and a big mouth under its nose.
  bilis: {
    back: '#8a9c8e', side: '#dbe4da', belly: '#fbfaf2', fin: '#d3d2b2',
    top: [[0.46, 0.028], [0.38, 0.048], [0.24, 0.064], [0.06, 0.068], [-0.14, 0.052], [-0.33, 0.028]],
    bottom: [[0.455, 0.034], [0.36, 0.06], [0.2, 0.076], [0.04, 0.076], [-0.15, 0.054], [-0.33, 0.026]],
    nose: -0.008, eye: { x: 0.425, y: -0.006, size: 0.031 }, mouth: { x: 0.365, y: 0.034 }, gill: 0.3,
    tail: { shape: 'forked', long: 0.18, tall: 0.12 },
    fins: [
      { on: 'back', from: 0.03, to: -0.06, edge: [[0.5, 0.085], [0.8, 0.055], [1.2, 0.02]] },
      { on: 'belly', from: -0.06, to: -0.18, edge: [[0.4, 0.06], [0.75, 0.035], [1.15, 0.014]] },
    ],
    sideFin: { x: 0.28, y: 0.048, long: 0.1, wide: 0.03, turn: 0.25 },
    bellyFin: { x: 0.07, long: 0.06, wide: 0.024 },
    markings: (brush, body) => {
      sideLine(brush, body, 0.29, -0.36, 0.36, 0.01, 'rgba(70, 92, 96, 0.55)', 0.012);
      sideLine(brush, body, 0.29, -0.36, 0.5, 0.034, '#fdffff', 0.026);
    },
  },

  // Belanak: a mullet with a blunt, flat head and two small fins on its back.
  belanak: {
    back: '#55696e', side: '#b7c4c3', belly: '#f8f7ef', fin: '#8a968f',
    top: [[0.48, 0.034], [0.4, 0.06], [0.26, 0.084], [0.08, 0.096], [-0.12, 0.08], [-0.25, 0.056], [-0.33, 0.044]],
    bottom: [[0.48, 0.032], [0.4, 0.062], [0.26, 0.092], [0.08, 0.104], [-0.12, 0.084], [-0.25, 0.056], [-0.33, 0.042]],
    eye: { x: 0.415, y: -0.008, size: 0.025 }, mouth: { x: 0.46, y: 0.016 }, gill: 0.275,
    tail: { shape: 'forked', long: 0.18, tall: 0.13 },
    fins: [
      { on: 'back', from: 0.1, to: 0.02, spines: 4, edge: [[0.1, 0.075], [0.5, 0.072], [1, 0.015]] },
      { on: 'back', from: -0.1, to: -0.19, edge: [[0.5, 0.078], [0.8, 0.05], [1.25, 0.02]] },
      { on: 'belly', from: -0.09, to: -0.19, edge: [[0.5, 0.075], [0.8, 0.045], [1.2, 0.02]] },
    ],
    sideFin: { x: 0.265, y: -0.006, long: 0.12, wide: 0.044, turn: 0.05 },
    bellyFin: { x: 0.13, long: 0.09, wide: 0.036 },
    scales: { size: 0.042, color: '#6b7d80' },
    markings: (brush, body) => {
      for (let i = 0; i < 5; i++) sideLine(brush, body, 0.26, -0.33, 0.16 + i * 0.11, 0.007, 'rgba(66, 86, 90, 0.4)');
    },
  },

  // Gelama: a croaker. It really croaks. Arched back, flat belly and golden fins.
  gelama: {
    back: '#84744f', side: '#d2c69f', belly: '#faf4e0', fin: '#d6ae52',
    top: [[0.46, 0.034], [0.38, 0.084], [0.26, 0.13], [0.12, 0.144], [-0.06, 0.118], [-0.2, 0.074], [-0.33, 0.036]],
    bottom: [[0.46, 0.04], [0.38, 0.07], [0.24, 0.092], [0.06, 0.1], [-0.1, 0.085], [-0.22, 0.056], [-0.33, 0.034]],
    nose: 0.016, eye: { x: 0.4, y: -0.026, size: 0.027 }, mouth: { x: 0.41, y: 0.042 }, gill: 0.265,
    tail: { shape: 'round', long: 0.16, tall: 0.075 },
    fins: [
      { on: 'back', from: 0.21, to: 0.04, spines: 10, edge: [[0.08, 0.055], [0.35, 0.09], [1, 0.02]] },
      { on: 'back', from: 0.04, to: -0.27, edge: [[0.05, 0.045], [0.5, 0.055], [1.04, 0.03]] },
      { on: 'belly', from: -0.09, to: -0.17, edge: [[0.35, 0.085], [0.8, 0.06], [1.25, 0.02]] },
    ],
    sideFin: { x: 0.25, y: 0.035, long: 0.17, wide: 0.046, turn: 0.22 },
    bellyFin: { x: 0.19, long: 0.12, wide: 0.044 },
    scales: { size: 0.036, color: '#927f54' },
    markings: (brush, body) => {
      for (let i = 0; i < 12; i++) bar(brush, body, 0.2 - i * 0.04, 0.04, 0.42, 0.006, 'rgba(96, 78, 44, 0.45)', 0.016);
    },
  },

  // Kerisi: a pink threadfin bream with yellow lines and a thread on its tail.
  kerisi: {
    back: '#d4655f', side: '#f3b7ae', belly: '#fff4ee', fin: '#eeb860',
    top: [[0.46, 0.036], [0.38, 0.08], [0.26, 0.115], [0.1, 0.126], [-0.08, 0.1], [-0.22, 0.062], [-0.33, 0.04]],
    bottom: [[0.46, 0.038], [0.38, 0.074], [0.26, 0.1], [0.1, 0.112], [-0.08, 0.094], [-0.22, 0.06], [-0.33, 0.038]],
    nose: 0.01, eye: { x: 0.39, y: -0.022, size: 0.032, color: '#f0b89a' }, mouth: { x: 0.43, y: 0.028 }, gill: 0.26,
    tail: { shape: 'forked', long: 0.2, tall: 0.145, color: '#e47a6c' },
    threads: [[-0.52, -0.135, -0.68, -0.17]],
    fins: [
      { on: 'back', from: 0.22, to: -0.24, spines: 17, edge: [[0.05, 0.045], [0.4, 0.06], [1, 0.05]] },
      { on: 'belly', from: -0.07, to: -0.22, edge: [[0.1, 0.045], [0.6, 0.055], [1.12, 0.03]] },
    ],
    sideFin: { x: 0.24, y: 0.032, long: 0.17, wide: 0.044, turn: 0.2, color: '#f6cdbf' },
    bellyFin: { x: 0.18, long: 0.13, wide: 0.036, color: '#f8ddd2' },
    scales: { size: 0.036, color: '#cf7c74' },
    markings: (brush, body) => {
      for (let i = 0; i < 4; i++) sideLine(brush, body, 0.24, -0.34, 0.34 + i * 0.15, 0.011, 'rgba(240, 190, 64, 0.85)', 0.006);
    },
  },

  // Bawal: a silver pomfret, round and flat as a plate.
  bawal: {
    back: '#74858f', side: '#cfd9de', belly: '#f7f9f8', fin: '#93a2aa',
    top: [[0.475, 0.06], [0.42, 0.13], [0.32, 0.205], [0.18, 0.254], [0.02, 0.238], [-0.14, 0.15], [-0.26, 0.058], [-0.33, 0.03]],
    bottom: [[0.475, 0.052], [0.41, 0.125], [0.3, 0.2], [0.15, 0.25], [0, 0.23], [-0.15, 0.145], [-0.26, 0.056], [-0.33, 0.028]],
    eye: { x: 0.405, y: -0.026, size: 0.026 }, mouth: { x: 0.462, y: 0.022 }, gill: 0.3,
    tail: { shape: 'forked', long: 0.22, tall: 0.19 },
    fins: [
      { on: 'back', from: 0.1, to: -0.28, edge: [[0.28, 0.115], [0.42, 0.06], [0.65, 0.032], [1.02, 0.014]] },
      { on: 'belly', from: 0.08, to: -0.28, edge: [[0.34, 0.15], [0.46, 0.065], [0.68, 0.034], [1.02, 0.014]] },
    ],
    sideFin: { x: 0.28, y: 0.02, long: 0.25, wide: 0.055, turn: -0.12 },
    scales: { size: 0.022, color: '#8c9ba4' },
  },

  // Senangin: a threadfin with loose feelers under its chin and a nose that sticks out.
  senangin: {
    back: '#76877e', side: '#d2dace', belly: '#fbf9ee', fin: '#d6b45a',
    top: [[0.475, 0.038], [0.4, 0.066], [0.26, 0.1], [0.1, 0.112], [-0.08, 0.094], [-0.22, 0.062], [-0.33, 0.044]],
    bottom: [[0.47, 0.036], [0.4, 0.066], [0.26, 0.092], [0.1, 0.1], [-0.08, 0.086], [-0.22, 0.06], [-0.33, 0.042]],
    nose: -0.004, eye: { x: 0.43, y: -0.014, size: 0.027 }, mouth: { x: 0.375, y: 0.046 }, gill: 0.275,
    tail: { shape: 'forked', long: 0.23, tall: 0.185 },
    threads: [[0.26, 0.075, 0.12, 0.17], [0.255, 0.077, 0.08, 0.16], [0.25, 0.079, 0.05, 0.145], [0.245, 0.08, 0.03, 0.128]],
    fins: [
      { on: 'back', from: 0.18, to: 0.08, spines: 7, edge: [[0.1, 0.085], [0.4, 0.09], [1, 0.015]] },
      { on: 'back', from: -0.07, to: -0.19, edge: [[0.45, 0.1], [0.75, 0.05], [1.2, 0.02]] },
      { on: 'belly', from: -0.07, to: -0.19, edge: [[0.45, 0.095], [0.75, 0.048], [1.2, 0.02]] },
    ],
    sideFin: { x: 0.255, y: 0.055, long: 0.15, wide: 0.044, turn: 0.2 },
    bellyFin: { x: 0.13, long: 0.08, wide: 0.034 },
    scales: { size: 0.032, color: '#8a9a90' },
  },

  // Tongkol: a small tuna, hard as a bullet, with dark waves on its back.
  tongkol: {
    back: '#1f4468', side: '#9db5c6', belly: '#f7f8f6', fin: '#33495c',
    top: [[0.47, 0.034], [0.38, 0.082], [0.24, 0.12], [0.08, 0.13], [-0.08, 0.1], [-0.2, 0.05], [-0.28, 0.022], [-0.33, 0.015]],
    bottom: [[0.47, 0.036], [0.38, 0.084], [0.24, 0.122], [0.08, 0.13], [-0.08, 0.1], [-0.2, 0.05], [-0.28, 0.022], [-0.33, 0.015]],
    eye: { x: 0.4, y: -0.012, size: 0.023 }, mouth: { x: 0.415, y: 0.026 }, gill: 0.26,
    tail: { shape: 'crescent', long: 0.17, tall: 0.17 },
    fins: [
      { on: 'back', from: 0.21, to: 0.02, spines: 11, edge: [[0.05, 0.095], [0.3, 0.05], [1, 0.01]] },
      { on: 'back', from: -0.02, to: -0.1, edge: [[0.6, 0.05], [0.85, 0.028], [1.2, 0.012]] },
      { on: 'belly', from: -0.04, to: -0.12, edge: [[0.6, 0.05], [0.85, 0.028], [1.2, 0.012]] },
    ],
    finlets: 7,
    sideFin: { x: 0.25, y: 0.012, long: 0.13, wide: 0.036, turn: 0.1 },
    bellyFin: { x: 0.2, long: 0.07, wide: 0.026 },
    markings: (brush, body) => {
      for (let i = 0; i < 10; i++) bar(brush, body, 0.03 - i * 0.03, 0.06, 0.38, 0.007, 'rgba(12, 30, 50, 0.75)', 0.026);
      for (const [x, y] of [[0.2, 0.05], [0.17, 0.066], [0.215, 0.074]] as const) dot(brush, x, y, 0.007, 'rgba(30, 50, 66, 0.7)');
    },
  },

  // Duri: a sea catfish with short whiskers and sharp spines.
  duri: {
    back: '#46565e', side: '#a5b0b1', belly: '#f7f5ee', fin: '#5f6b6e',
    top: [[0.475, 0.028], [0.4, 0.056], [0.3, 0.086], [0.18, 0.108], [0, 0.098], [-0.18, 0.058], [-0.33, 0.03]],
    bottom: [[0.475, 0.036], [0.4, 0.066], [0.28, 0.096], [0.1, 0.108], [-0.08, 0.082], [-0.22, 0.046], [-0.33, 0.028]],
    nose: 0.008, eye: { x: 0.405, y: -0.004, size: 0.021 }, mouth: { x: 0.43, y: 0.036 }, gill: 0.27,
    tail: { shape: 'forked', long: 0.23, tall: 0.165 },
    fins: [
      { on: 'back', from: 0.2, to: 0.11, edge: [[0.55, 0.135], [0.8, 0.085], [1.35, 0.03]] },
      { on: 'back', from: -0.14, to: -0.2, edge: [[0.55, 0.045], [1.3, 0.035]], color: '#33404a' },
      { on: 'belly', from: -0.09, to: -0.2, edge: [[0.5, 0.07], [0.8, 0.045], [1.2, 0.015]] },
    ],
    sideFin: { x: 0.255, y: 0.052, long: 0.15, wide: 0.036, turn: 0.35 },
    bellyFin: { x: 0.01, long: 0.075, wide: 0.034 },
    whiskers: [{ x: 0.465, y: 0.018, long: 0.2, droop: 0.05 }, { x: 0.445, y: 0.042, long: 0.1, droop: 0.045 }],
  },

  // Parang: a wolf herring, long and thin like the knife it is named after, with fangs.
  parang: {
    back: '#35687f', side: '#c6d6dc', belly: '#f8f9f5', fin: '#8c9c94',
    top: [[0.47, 0.022], [0.38, 0.04], [0.2, 0.056], [0, 0.06], [-0.18, 0.046], [-0.33, 0.026]],
    bottom: [[0.475, 0.028], [0.38, 0.052], [0.2, 0.068], [0, 0.07], [-0.18, 0.052], [-0.33, 0.024]],
    nose: -0.014, eye: { x: 0.41, y: -0.008, size: 0.02 }, mouth: { x: 0.42, y: 0.028, teeth: true }, gill: 0.305,
    tail: { shape: 'forked', long: 0.2, tall: 0.15 },
    fins: [
      { on: 'back', from: -0.1, to: -0.17, edge: [[0.5, 0.06], [0.85, 0.035], [1.25, 0.014]] },
      { on: 'belly', from: -0.09, to: -0.3, edge: [[0.12, 0.045], [0.4, 0.022], [1.02, 0.012]] },
    ],
    sideFin: { x: 0.285, y: 0.045, long: 0.1, wide: 0.026, turn: 0.2 },
    bellyFin: { x: 0.04, long: 0.04, wide: 0.02 },
    markings: (brush, body) => sideLine(brush, body, 0.29, -0.34, 0.4, 0.018, 'rgba(255, 255, 255, 0.55)'),
  },

  // Talang: a queenfish. Long jaws, tough skin and a row of thumb prints.
  talang: {
    back: '#46747a', side: '#c4d4d1', belly: '#faf9f1', fin: '#8b9668',
    top: [[0.47, 0.028], [0.38, 0.066], [0.26, 0.108], [0.1, 0.13], [-0.06, 0.108], [-0.2, 0.054], [-0.33, 0.022]],
    bottom: [[0.47, 0.034], [0.38, 0.074], [0.26, 0.114], [0.1, 0.134], [-0.06, 0.11], [-0.2, 0.054], [-0.33, 0.022]],
    eye: { x: 0.4, y: -0.014, size: 0.024 }, mouth: { x: 0.365, y: 0.04 }, gill: 0.265,
    tail: { shape: 'forked', long: 0.22, tall: 0.185, tip: '#59603e' },
    fins: [
      { on: 'back', from: 0.18, to: 0.07, spines: 6, edge: [[0.1, 0.025], [0.6, 0.035], [1, 0.02]] },
      { on: 'back', from: 0.05, to: -0.28, edge: [[0.18, 0.1], [0.3, 0.045], [0.6, 0.028], [1.02, 0.014]] },
      { on: 'belly', from: 0.03, to: -0.28, edge: [[0.18, 0.095], [0.3, 0.042], [0.6, 0.026], [1.02, 0.014]] },
    ],
    sideFin: { x: 0.25, y: 0.03, long: 0.12, wide: 0.044, turn: 0.2 },
    bellyFin: { x: 0.18, long: 0.07, wide: 0.03 },
    markings: (brush, body) => {
      for (let i = 0; i < 7; i++) brush.ellipse(0.19 - i * 0.062, body.top(0.19 - i * 0.062) * 0.24, 0.015, 0.024 - i * 0.0014, 'rgba(56, 82, 92, 0.62)');
    },
  },

  // Kurau: a giant threadfin, the golden cousin of the Senangin and much stronger.
  kurau: {
    back: '#5f6a54', side: '#cdc798', belly: '#fbf5de', fin: '#c4923a',
    top: [[0.475, 0.042], [0.4, 0.078], [0.26, 0.128], [0.1, 0.146], [-0.08, 0.12], [-0.22, 0.074], [-0.33, 0.05]],
    bottom: [[0.47, 0.04], [0.4, 0.076], [0.26, 0.11], [0.1, 0.122], [-0.08, 0.104], [-0.22, 0.07], [-0.33, 0.048]],
    nose: -0.004, eye: { x: 0.43, y: -0.018, size: 0.024 }, mouth: { x: 0.365, y: 0.052 }, gill: 0.26,
    tail: { shape: 'forked', long: 0.23, tall: 0.2 },
    threads: [[0.25, 0.09, 0.14, 0.18], [0.245, 0.092, 0.1, 0.175], [0.24, 0.094, 0.07, 0.165]],
    fins: [
      { on: 'back', from: 0.17, to: 0.07, spines: 7, edge: [[0.1, 0.085], [0.4, 0.09], [1, 0.015]] },
      { on: 'back', from: -0.06, to: -0.19, edge: [[0.45, 0.115], [0.75, 0.06], [1.2, 0.022]] },
      { on: 'belly', from: -0.07, to: -0.19, edge: [[0.45, 0.105], [0.75, 0.055], [1.2, 0.022]] },
    ],
    sideFin: { x: 0.24, y: 0.065, long: 0.17, wide: 0.05, turn: 0.2, color: '#5a4c30' },
    bellyFin: { x: 0.12, long: 0.09, wide: 0.038 },
    scales: { size: 0.036, color: '#8a8152' },
  },

  // Merah: a red snapper.
  merah: {
    back: '#a82c2a', side: '#e46a5e', belly: '#fcd8cc', fin: '#c4352e',
    top: [[0.465, 0.06], [0.4, 0.125], [0.3, 0.185], [0.17, 0.212], [0.01, 0.196], [-0.14, 0.144], [-0.25, 0.086], [-0.33, 0.06]],
    bottom: [[0.465, 0.052], [0.38, 0.094], [0.26, 0.132], [0.1, 0.148], [-0.06, 0.134], [-0.2, 0.088], [-0.33, 0.056]],
    nose: 0.022, eye: { x: 0.375, y: -0.05, size: 0.029, color: '#f0c04a' }, mouth: { x: 0.4, y: 0.052 }, gill: 0.235,
    tail: { shape: 'straight', long: 0.18, tall: 0.145, tip: '#6e1c20' },
    fins: [
      { on: 'back', from: 0.23, to: -0.06, spines: 11, edge: [[0.05, 0.035], [0.3, 0.075], [1, 0.055]] },
      { on: 'back', from: -0.06, to: -0.25, edge: [[0.03, 0.058], [0.7, 0.11], [1.2, 0.03]] },
      { on: 'belly', from: -0.09, to: -0.22, edge: [[0.2, 0.07], [0.75, 0.115], [1.25, 0.03]] },
    ],
    sideFin: { x: 0.22, y: 0.045, long: 0.21, wide: 0.055, turn: 0.22, color: '#e98574' },
    bellyFin: { x: 0.18, long: 0.14, wide: 0.05 },
    scales: { size: 0.044, color: '#a83c36' },
  },

  // Belitong: a mahi-mahi. A forehead like a wall, a fin from head to tail, and colours like a parrot.
  belitong: {
    back: '#1c8068', side: '#a5cf4c', belly: '#f8ea8c', fin: '#2468a4',
    top: [[0.488, 0.085], [0.455, 0.138], [0.37, 0.162], [0.2, 0.146], [0, 0.108], [-0.18, 0.06], [-0.33, 0.028]],
    bottom: [[0.475, 0.052], [0.39, 0.088], [0.22, 0.102], [0.04, 0.09], [-0.15, 0.058], [-0.33, 0.026]],
    nose: 0.012, eye: { x: 0.41, y: -0.014, size: 0.024 }, mouth: { x: 0.405, y: 0.044 }, gill: 0.275,
    tail: { shape: 'forked', long: 0.24, tall: 0.2, color: '#dcc23a' },
    fins: [
      { on: 'back', from: 0.38, to: -0.29, edge: [[0.05, 0.055], [0.18, 0.095], [0.5, 0.07], [1.02, 0.022]] },
      { on: 'belly', from: 0.02, to: -0.29, edge: [[0.08, 0.05], [0.3, 0.034], [1.02, 0.016]], color: '#cfc658' },
    ],
    sideFin: { x: 0.26, y: 0.025, long: 0.15, wide: 0.044, turn: 0.2, color: '#d8c84c' },
    bellyFin: { x: 0.22, long: 0.13, wide: 0.032, color: '#3a7aa0' },
    markings: (brush, body) => {
      spots(brush, body, 60, 0.85, 0.0062, 'rgba(24, 84, 150, 0.85)', 0.45);
      spots(brush, body, 24, 0.5, 0.005, 'rgba(160, 240, 220, 0.8)', 0.4);
    },
  },

  // Setuhuk: a black marlin. As strong as the Layaran is fast, with a thick body and a low fin.
  setuhuk: {
    back: '#182a40', side: '#647c92', belly: '#f0f3f2', fin: '#1f3147',
    top: [[0.44, 0.03], [0.385, 0.066], [0.29, 0.112], [0.14, 0.12], [-0.02, 0.1], [-0.18, 0.054], [-0.28, 0.025], [-0.33, 0.02]],
    bottom: [[0.44, 0.026], [0.38, 0.056], [0.28, 0.092], [0.14, 0.108], [-0.02, 0.094], [-0.18, 0.052], [-0.28, 0.024], [-0.33, 0.019]],
    eye: { x: 0.37, y: -0.008, size: 0.02 }, mouth: { x: 0.36, y: 0.024 }, gill: 0.24,
    tail: { shape: 'crescent', long: 0.21, tall: 0.23 },
    fins: [
      { on: 'back', from: 0.27, to: -0.12, edge: [[0.07, 0.07], [0.17, 0.125], [0.27, 0.06], [0.5, 0.032], [1, 0.016]] },
      { on: 'back', from: -0.19, to: -0.24, edge: [[0.5, 0.034], [1.4, 0.02]] },
      { on: 'belly', from: -0.04, to: -0.14, edge: [[0.55, 0.09], [0.8, 0.045], [1.15, 0.015]] },
      { on: 'belly', from: -0.19, to: -0.24, edge: [[0.5, 0.032], [1.4, 0.018]] },
    ],
    sideFin: { x: 0.22, y: 0.05, long: 0.22, wide: 0.044, turn: 0.45 },
    bellyFin: { x: 0.2, long: 0.13, wide: 0.012, turn: 0.35 },
    bill: 0.15,
    markings: (brush, body) => {
      for (let i = 0; i < 12; i++) bar(brush, body, 0.19 - i * 0.04, 0.06, 0.62, 0.0065, 'rgba(150, 190, 222, 0.5)');
    },
  },
};
