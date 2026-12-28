import { bar, dot, sideLine, spots, spread, type FishLook } from './fishLook';

/** The fish of Paya Bakau, after the real species. */
export const MANGROVE_LOOKS: Record<string, FishLook> = {
  // Belacak: a mudskipper. Eyes on top of its head, a sail on its back and strong front fins.
  belacak: {
    back: '#5b5a3e', side: '#8d8a66', belly: '#d8d2b4', fin: '#6d6a4a',
    top: [[0.48, 0.05], [0.42, 0.08], [0.32, 0.086], [0.16, 0.08], [-0.02, 0.068], [-0.2, 0.052], [-0.33, 0.04]],
    bottom: [[0.48, 0.046], [0.42, 0.068], [0.3, 0.076], [0.14, 0.076], [-0.04, 0.064], [-0.2, 0.048], [-0.33, 0.038]],
    nose: 0.012, eye: { x: 0.4, y: -0.088, size: 0.036, color: '#d8a24c' }, mouth: { x: 0.41, y: 0.03, lips: true }, gill: 0.24,
    tail: { shape: 'round', long: 0.16, tall: 0.07 },
    fins: [
      { on: 'back', from: 0.17, to: 0.02, spines: 8, edge: [[0.05, 0.12], [0.35, 0.14], [1.05, 0.04]], tip: '#4a86b8' },
      { on: 'back', from: -0.04, to: -0.27, edge: [[0.05, 0.06], [0.5, 0.075], [1.05, 0.04]], tip: '#4a86b8' },
      { on: 'belly', from: -0.06, to: -0.27, edge: [[0.05, 0.03], [0.5, 0.036], [1.03, 0.02]] },
    ],
    sideFin: { x: 0.21, y: 0.03, long: 0.15, wide: 0.08, turn: 0.75, color: '#7d7852' },
    bellyFin: { x: 0.2, long: 0.08, wide: 0.036 },
    markings: (brush, body) => {
      for (let i = 0; i < 6; i++) bar(brush, body, 0.2 - i * 0.09, 0, 0.75, 0.018, 'rgba(48, 46, 28, 0.45)', 0.03);
      spots(brush, body, 34, 0.7, 0.0055, 'rgba(120, 198, 214, 0.9)', 0.42);
    },
  },

  // Kapas: a silver biddy. Bright and deep, with a mouth that stretches out like a tube.
  kapas: {
    back: '#8da0a2', side: '#dfe6e4', belly: '#fdfdf8', fin: '#d9d3a4',
    top: [[0.465, 0.04], [0.39, 0.09], [0.28, 0.142], [0.14, 0.162], [-0.04, 0.136], [-0.2, 0.078], [-0.33, 0.036]],
    bottom: [[0.465, 0.036], [0.38, 0.072], [0.26, 0.108], [0.1, 0.122], [-0.06, 0.106], [-0.2, 0.066], [-0.33, 0.034]],
    nose: 0.012, eye: { x: 0.39, y: -0.026, size: 0.036 }, mouth: { x: 0.455, y: 0.03, lips: true }, gill: 0.265,
    tail: { shape: 'forked', long: 0.2, tall: 0.155 },
    fins: [
      { on: 'back', from: 0.18, to: -0.22, spines: 13, edge: [[0.06, 0.09], [0.16, 0.11], [0.45, 0.045], [1, 0.03]], tip: '#4c5450' },
      { on: 'belly', from: -0.08, to: -0.21, edge: [[0.15, 0.055], [0.5, 0.045], [1.1, 0.02]] },
    ],
    sideFin: { x: 0.25, y: 0.03, long: 0.19, wide: 0.042, turn: 0.2, color: '#ece9cc' },
    bellyFin: { x: 0.16, long: 0.1, wide: 0.036 },
    scales: { size: 0.044, color: '#9fb0b0' },
    markings: (brush, body) => {
      for (let i = 0; i < 7; i++) bar(brush, body, 0.18 - i * 0.065, 0.02, 0.36, 0.009, 'rgba(96, 116, 122, 0.35)');
    },
  },

  // Kitang: the spotted scat, almost round, with leopard spots.
  kitang: {
    back: '#6f6a3c', side: '#b9b071', belly: '#ebe5bd', fin: '#7d7440',
    top: [[0.465, 0.05], [0.4, 0.11], [0.32, 0.19], [0.2, 0.25], [0.04, 0.252], [-0.12, 0.19], [-0.24, 0.1], [-0.33, 0.052]],
    bottom: [[0.465, 0.046], [0.38, 0.11], [0.27, 0.18], [0.12, 0.222], [-0.04, 0.21], [-0.17, 0.142], [-0.26, 0.078], [-0.33, 0.05]],
    eye: { x: 0.395, y: -0.03, size: 0.031, color: '#dca94e' }, mouth: { x: 0.462, y: 0.02 }, gill: 0.28,
    tail: { shape: 'straight', long: 0.14, tall: 0.12 },
    fins: [
      { on: 'back', from: 0.16, to: -0.08, spines: 11, edge: [[0.08, 0.045], [0.35, 0.08], [1, 0.03]] },
      { on: 'back', from: -0.08, to: -0.28, edge: [[0.1, 0.075], [0.5, 0.09], [1.15, 0.04]] },
      { on: 'belly', from: -0.06, to: -0.28, edge: [[0.1, 0.06], [0.5, 0.085], [1.15, 0.04]] },
    ],
    sideFin: { x: 0.255, y: 0.05, long: 0.12, wide: 0.055, turn: 0.2 },
    bellyFin: { x: 0.18, long: 0.12, wide: 0.044 },
    scales: { size: 0.022, color: '#7d7547' },
    markings: (brush, body) => {
      spots(brush, body, 40, 0.78, 0.016, 'rgba(44, 40, 24, 0.82)', 0.32, -0.3);
      for (let i = 0; i < 4; i++) bar(brush, body, 0.33 - i * 0.06, 0, 0.16, 0.012, 'rgba(178, 74, 38, 0.75)');
    },
  },

  // Jolong-jolong: a halfbeak. Its lower jaw is a long needle with a red tip.
  'jolong-jolong': {
    back: '#5c8a74', side: '#cfdcd2', belly: '#fafaf2', fin: '#c9c890',
    top: [[0.46, 0.024], [0.38, 0.036], [0.24, 0.045], [0.04, 0.048], [-0.16, 0.042], [-0.33, 0.024]],
    bottom: [[0.46, 0.026], [0.38, 0.042], [0.24, 0.052], [0.04, 0.054], [-0.16, 0.044], [-0.33, 0.022]],
    nose: 0.018, eye: { x: 0.415, y: -0.006, size: 0.024 }, mouth: { x: 0.45, y: 0.014 }, gill: 0.325, bill: 0.15,
    tail: { shape: 'forked', long: 0.15, tall: 0.09, tip: '#8a8a4e' },
    fins: [
      { on: 'back', from: -0.13, to: -0.28, edge: [[0.15, 0.05], [0.4, 0.03], [1.06, 0.016]] },
      { on: 'belly', from: -0.15, to: -0.28, edge: [[0.15, 0.045], [0.4, 0.026], [1.06, 0.014]] },
    ],
    sideFin: { x: 0.31, y: 0.004, long: 0.11, wide: 0.034, turn: 0.05 },
    bellyFin: { x: -0.06, long: 0.05, wide: 0.022 },
    scales: { size: 0.026, color: '#7da08c' },
    markings: (brush, body) => sideLine(brush, body, 0.32, -0.36, 0.42, 0.012, 'rgba(238, 250, 250, 0.95)', 0.02),
  },

  // Lidah: a tongue sole, a flat brown leaf with both eyes on one side.
  lidah: {
    back: '#7a6040', side: '#96794f', belly: '#a98c60', fin: '#8a6c45',
    top: [[0.48, 0.055], [0.42, 0.088], [0.3, 0.112], [0.12, 0.116], [-0.08, 0.094], [-0.24, 0.056], [-0.33, 0.026]],
    bottom: [[0.48, 0.05], [0.42, 0.084], [0.3, 0.108], [0.12, 0.112], [-0.08, 0.092], [-0.24, 0.054], [-0.33, 0.026]],
    nose: 0.01, eye: { x: 0.385, y: -0.036, size: 0.015, color: '#c8a860' }, secondEye: { x: 0.36, y: 0.002 },
    mouth: { x: 0.425, y: 0.046 }, gill: 0.27,
    tail: { shape: 'point', long: 0.17, tall: 0.05 },
    fins: [
      { on: 'back', from: 0.44, to: -0.325, edge: [[0.03, 0.022], [0.3, 0.036], [0.8, 0.034], [1.03, 0.012]] },
      { on: 'belly', from: 0.24, to: -0.325, edge: [[0.03, 0.022], [0.3, 0.036], [0.8, 0.034], [1.03, 0.012]] },
    ],
    sideFin: { x: 0.26, y: 0.03, long: 0.04, wide: 0.02, turn: 0.2 },
    scales: { size: 0.026, color: '#5e482e' },
    markings: (brush, body) => {
      for (const at of [0.2, 0.5]) sideLine(brush, body, 0.3, -0.33, at, 0.006, 'rgba(58, 42, 26, 0.6)');
      for (let i = 0; i < 15; i++) {
        const x = 0.3 - i * 0.04;
        brush.ellipse(x, body.top(x) + (body.bottom(x) - body.top(x)) * (0.2 + spread(i) * 0.6), 0.02 + spread(i + 9) * 0.014, 0.013, 'rgba(66, 48, 30, 0.42)');
      }
    },
  },

  // Kerong-kerong: a crescent perch, with curved stripes like a target.
  'kerong-kerong': {
    back: '#7d8a90', side: '#d8dedc', belly: '#fbfbf5', fin: '#c9c7a8',
    top: [[0.46, 0.036], [0.38, 0.084], [0.26, 0.13], [0.1, 0.144], [-0.08, 0.118], [-0.22, 0.072], [-0.33, 0.044]],
    bottom: [[0.46, 0.038], [0.38, 0.076], [0.26, 0.108], [0.1, 0.122], [-0.08, 0.106], [-0.22, 0.068], [-0.33, 0.042]],
    nose: 0.01, eye: { x: 0.395, y: -0.024, size: 0.03 }, mouth: { x: 0.435, y: 0.03 }, gill: 0.265,
    tail: { shape: 'forked', long: 0.18, tall: 0.14, color: '#e6e4d2', tip: '#23282a' },
    fins: [
      { on: 'back', from: 0.2, to: -0.02, spines: 11, edge: [[0.08, 0.05], [0.4, 0.09], [1, 0.03]], tip: '#23282a' },
      { on: 'back', from: -0.03, to: -0.2, edge: [[0.15, 0.075], [0.5, 0.06], [1.15, 0.025]], tip: '#23282a' },
      { on: 'belly', from: -0.07, to: -0.2, edge: [[0.2, 0.07], [0.6, 0.055], [1.15, 0.025]] },
    ],
    sideFin: { x: 0.25, y: 0.04, long: 0.14, wide: 0.044, turn: 0.2 },
    bellyFin: { x: 0.18, long: 0.11, wide: 0.04 },
    scales: { size: 0.026, color: '#95a2a4' },
    markings: (brush, body) => {
      for (const [from, dip] of [[-0.035, 0.02], [0, 0.06], [0.028, 0.105]] as const) {
        const right = 0.24 - from * 1.2;
        const y = body.top(right) * 0.75 + from + 0.02;
        brush.curve({ x: right, y }, { x: -0.02, y: y + dip * 1.7 }, { x: -0.34, y: from * 0.35 }, 0.017, '#2a2f30');
      }
    },
  },

  // Sumpit: the archerfish, silver with black patches, a flat back and a mouth that points up.
  sumpit: {
    back: '#8c9478', side: '#dfe3d4', belly: '#fbfaf0', fin: '#c9bd6a',
    top: [[0.475, 0.022], [0.4, 0.05], [0.28, 0.084], [0.12, 0.116], [-0.03, 0.13], [-0.18, 0.09], [-0.33, 0.048]],
    bottom: [[0.475, 0.048], [0.4, 0.095], [0.28, 0.14], [0.12, 0.166], [-0.04, 0.152], [-0.2, 0.092], [-0.33, 0.046]],
    nose: -0.006, eye: { x: 0.4, y: -0.004, size: 0.036, color: '#e2c25a' }, mouth: { x: 0.415, y: 0.046 }, gill: 0.26,
    tail: { shape: 'straight', long: 0.16, tall: 0.12 },
    fins: [
      { on: 'back', from: -0.02, to: -0.13, spines: 5, edge: [[0.15, 0.1], [0.45, 0.085], [1, 0.055]] },
      { on: 'back', from: -0.13, to: -0.27, edge: [[0.02, 0.06], [0.4, 0.06], [1.1, 0.03]], tip: '#26281f' },
      { on: 'belly', from: -0.04, to: -0.27, edge: [[0.1, 0.06], [0.5, 0.07], [1.1, 0.035]], tip: '#26281f' },
    ],
    sideFin: { x: 0.245, y: 0.02, long: 0.16, wide: 0.044, turn: 0.15 },
    bellyFin: { x: 0.16, long: 0.09, wide: 0.036 },
    scales: { size: 0.03, color: '#a4a890' },
    markings: (brush, body) => {
      for (const [x, wide, end] of [[0.335, 0.026, 0.42], [0.2, 0.032, 0.42], [0.06, 0.036, 0.42], [-0.09, 0.034, 0.44], [-0.24, 0.03, 0.62]] as const) {
        bar(brush, body, x, -0.12, end, wide * 1.7, '#22251e', 0.004);
      }
    },
  },

  // Bulan-bulan: a small tarpon. Mirror scales, a jaw that points up and a thread on its back fin.
  'bulan-bulan': {
    back: '#4a6f74', side: '#cddad9', belly: '#fbfbf6', fin: '#aebc9c',
    top: [[0.475, 0.026], [0.4, 0.054], [0.28, 0.088], [0.12, 0.108], [-0.06, 0.096], [-0.2, 0.06], [-0.33, 0.034]],
    bottom: [[0.475, 0.044], [0.4, 0.084], [0.28, 0.114], [0.12, 0.124], [-0.06, 0.104], [-0.2, 0.06], [-0.33, 0.032]],
    nose: -0.012, eye: { x: 0.4, y: -0.01, size: 0.038 }, mouth: { x: 0.385, y: 0.05 }, gill: 0.26,
    tail: { shape: 'forked', long: 0.23, tall: 0.18 },
    threads: [[-0.065, -0.13, -0.26, -0.115]],
    fins: [
      { on: 'back', from: 0.05, to: -0.06, edge: [[0.45, 0.115], [0.75, 0.07], [1.25, 0.03]] },
      { on: 'belly', from: -0.1, to: -0.25, edge: [[0.2, 0.075], [0.45, 0.04], [1.08, 0.018]] },
    ],
    sideFin: { x: 0.25, y: 0.075, long: 0.14, wide: 0.036, turn: 0.3 },
    bellyFin: { x: 0.05, long: 0.09, wide: 0.036 },
    scales: { size: 0.064, color: '#6f8f92' },
  },

  // Dengkis: a rabbitfish, olive with pale spots and a row of sharp spines.
  dengkis: {
    back: '#626b45', side: '#9ba178', belly: '#d9d8b8', fin: '#7c8156',
    top: [[0.465, 0.038], [0.39, 0.084], [0.28, 0.126], [0.12, 0.146], [-0.06, 0.124], [-0.21, 0.066], [-0.33, 0.026]],
    bottom: [[0.465, 0.036], [0.38, 0.076], [0.26, 0.118], [0.1, 0.136], [-0.06, 0.118], [-0.21, 0.064], [-0.33, 0.026]],
    nose: 0.012, eye: { x: 0.4, y: -0.02, size: 0.031 }, mouth: { x: 0.468, y: 0.026, lips: true }, gill: 0.29,
    tail: { shape: 'forked', long: 0.18, tall: 0.135 },
    fins: [
      { on: 'back', from: 0.24, to: -0.27, spines: 19, edge: [[0.04, 0.045], [0.4, 0.062], [0.85, 0.055], [1.02, 0.02]] },
      { on: 'belly', from: 0.02, to: -0.27, spines: 12, edge: [[0.05, 0.04], [0.5, 0.055], [1.03, 0.02]] },
    ],
    sideFin: { x: 0.265, y: 0.03, long: 0.13, wide: 0.05, turn: 0.2 },
    bellyFin: { x: 0.17, long: 0.09, wide: 0.034 },
    markings: (brush, body) => {
      spots(brush, body, 85, 0.88, 0.0068, 'rgba(228, 236, 214, 0.85)', 0.34);
      brush.ellipse(0.235, -0.052, 0.022, 0.016, 'rgba(52, 58, 32, 0.6)');
    },
  },

  // Gerut-gerut: a silver grunter with a sloping head and rows of dark dashes.
  'gerut-gerut': {
    back: '#75808a', side: '#c9d0cf', belly: '#f8f7f0', fin: '#a8a488',
    top: [[0.46, 0.042], [0.38, 0.104], [0.28, 0.152], [0.14, 0.168], [-0.04, 0.138], [-0.2, 0.08], [-0.33, 0.048]],
    bottom: [[0.46, 0.034], [0.38, 0.062], [0.26, 0.09], [0.1, 0.104], [-0.08, 0.094], [-0.22, 0.066], [-0.33, 0.046]],
    nose: 0.03, eye: { x: 0.375, y: -0.034, size: 0.03, color: '#d9b45c' }, mouth: { x: 0.45, y: 0.046, lips: true }, gill: 0.25,
    tail: { shape: 'straight', long: 0.17, tall: 0.13, tip: '#4a4e4a' },
    fins: [
      { on: 'back', from: 0.21, to: -0.05, spines: 11, edge: [[0.08, 0.05], [0.35, 0.1], [1, 0.045]] },
      { on: 'back', from: -0.05, to: -0.25, edge: [[0.05, 0.05], [0.5, 0.06], [1.1, 0.03]] },
      { on: 'belly', from: -0.1, to: -0.2, spines: 3, edge: [[0.3, 0.095], [0.6, 0.065], [1.2, 0.025]] },
    ],
    sideFin: { x: 0.235, y: 0.036, long: 0.2, wide: 0.05, turn: 0.2 },
    bellyFin: { x: 0.18, long: 0.12, wide: 0.044 },
    scales: { size: 0.038, color: '#86918f' },
    markings: (brush, body) => {
      for (let row = 0; row < 4; row++) {
        for (let i = 0; i < 9; i++) {
          const x = 0.2 - i * 0.055 - (row % 2) * 0.025;
          brush.ellipse(x, body.top(x) * (0.78 - row * 0.22), 0.012, 0.008, 'rgba(64, 68, 66, 0.62)');
        }
      }
    },
  },

  // Daun Baru: a sicklefish, tall and flat with side fins like a sickle.
  'daun-baru': {
    back: '#66706a', side: '#b9c1b8', belly: '#eceee4', fin: '#8f958a',
    top: [[0.465, 0.06], [0.41, 0.15], [0.32, 0.23], [0.18, 0.262], [0.02, 0.23], [-0.14, 0.14], [-0.25, 0.07], [-0.33, 0.04]],
    bottom: [[0.465, 0.05], [0.38, 0.11], [0.26, 0.164], [0.1, 0.192], [-0.06, 0.166], [-0.2, 0.086], [-0.33, 0.038]],
    nose: 0.03, eye: { x: 0.385, y: -0.042, size: 0.027 }, mouth: { x: 0.465, y: 0.044, lips: true }, gill: 0.265,
    tail: { shape: 'straight', long: 0.16, tall: 0.13 },
    fins: [
      { on: 'back', from: 0.1, to: -0.27, edge: [[0.06, 0.12], [0.18, 0.15], [0.5, 0.075], [1.03, 0.03]] },
      { on: 'belly', from: 0, to: -0.27, edge: [[0.08, 0.075], [0.4, 0.07], [1.05, 0.028]] },
    ],
    sideFin: { x: 0.25, y: 0.04, long: 0.36, wide: 0.055, turn: 0.1, color: '#6d746c' },
    bellyFin: { x: 0.18, long: 0.13, wide: 0.046 },
    scales: { size: 0.03, color: '#838c82' },
    markings: (brush, body) => {
      for (let i = 0; i < 7; i++) bar(brush, body, 0.22 - i * 0.075, 0, 0.7, 0.02, 'rgba(62, 70, 64, 0.26)');
    },
  },

  // Lundu: a small brown catfish with whiskers almost as long as itself.
  lundu: {
    back: '#5a4a38', side: '#94805f', belly: '#ece0c4', fin: '#6f5b43',
    top: [[0.475, 0.026], [0.4, 0.056], [0.3, 0.09], [0.18, 0.11], [0, 0.094], [-0.18, 0.062], [-0.33, 0.042]],
    bottom: [[0.475, 0.034], [0.4, 0.064], [0.28, 0.092], [0.1, 0.1], [-0.08, 0.08], [-0.22, 0.054], [-0.33, 0.04]],
    nose: 0.01, eye: { x: 0.4, y: -0.018, size: 0.019 }, mouth: { x: 0.43, y: 0.034 }, gill: 0.265,
    tail: { shape: 'forked', long: 0.18, tall: 0.12 },
    fins: [
      { on: 'back', from: 0.19, to: 0.08, edge: [[0.35, 0.12], [0.75, 0.085], [1.2, 0.03]] },
      { on: 'back', from: -0.03, to: -0.23, edge: [[0.2, 0.045], [0.6, 0.055], [1.06, 0.02]] },
      { on: 'belly', from: -0.1, to: -0.23, edge: [[0.4, 0.06], [0.8, 0.045], [1.2, 0.018]] },
    ],
    sideFin: { x: 0.25, y: 0.052, long: 0.14, wide: 0.04, turn: 0.35 },
    bellyFin: { x: 0.02, long: 0.075, wide: 0.034 },
    whiskers: [{ x: 0.47, y: 0, long: 0.62, droop: 0.06 }, { x: 0.455, y: 0.034, long: 0.34, droop: 0.075 }, { x: 0.435, y: 0.046, long: 0.2, droop: 0.07 }],
    markings: (brush, body) => {
      sideLine(brush, body, 0.25, -0.33, 0.34, 0.011, 'rgba(232, 214, 174, 0.6)', 0.006);
      sideLine(brush, body, 0.25, -0.33, 0.58, 0.011, 'rgba(232, 214, 174, 0.5)', 0.006);
      dot(brush, 0.225, -0.03, 0.017, 'rgba(38, 28, 20, 0.65)');
    },
  },

  // Ungah: the mangrove jack, copper red with a strong jaw and big scales.
  ungah: {
    back: '#6d2f22', side: '#b25a3a', belly: '#e9b48e', fin: '#8c3626',
    top: [[0.465, 0.042], [0.39, 0.094], [0.28, 0.142], [0.14, 0.16], [-0.02, 0.144], [-0.18, 0.1], [-0.33, 0.062]],
    bottom: [[0.465, 0.046], [0.38, 0.086], [0.26, 0.12], [0.1, 0.136], [-0.06, 0.122], [-0.2, 0.086], [-0.33, 0.06]],
    nose: 0.014, eye: { x: 0.39, y: -0.03, size: 0.027, color: '#e8a040' }, mouth: { x: 0.385, y: 0.044, teeth: true }, gill: 0.245,
    tail: { shape: 'straight', long: 0.17, tall: 0.13, tip: '#451a14' },
    fins: [
      { on: 'back', from: 0.2, to: -0.08, spines: 10, edge: [[0.06, 0.045], [0.35, 0.078], [1, 0.05]] },
      { on: 'back', from: -0.08, to: -0.25, edge: [[0.05, 0.055], [0.6, 0.088], [1.15, 0.035]] },
      { on: 'belly', from: -0.1, to: -0.22, edge: [[0.2, 0.06], [0.7, 0.09], [1.2, 0.03]] },
    ],
    sideFin: { x: 0.23, y: 0.04, long: 0.18, wide: 0.052, turn: 0.22, color: '#c4694a' },
    bellyFin: { x: 0.17, long: 0.12, wide: 0.046 },
    scales: { size: 0.05, color: '#5c2418' },
    markings: (brush, body) => {
      for (let i = 0; i < 8; i++) bar(brush, body, 0.18 - i * 0.065, 0.04, 0.66, 0.012, 'rgba(70, 22, 14, 0.24)');
      brush.curve({ x: 0.45, y: 0.006 }, { x: 0.41, y: 0.012 }, { x: 0.35, y: 0.008 }, 0.007, 'rgba(120, 190, 220, 0.75)');
    },
  },

  // Sembilang: an eel-tailed catfish. Its back and belly fins meet at a pointed tail.
  sembilang: {
    back: '#38332c', side: '#6a5f50', belly: '#cbbda4', fin: '#4b4338',
    top: [[0.48, 0.03], [0.41, 0.06], [0.3, 0.084], [0.14, 0.088], [-0.06, 0.068], [-0.22, 0.044], [-0.33, 0.026]],
    bottom: [[0.48, 0.04], [0.41, 0.07], [0.3, 0.098], [0.14, 0.102], [-0.06, 0.074], [-0.22, 0.044], [-0.33, 0.024]],
    nose: 0.01, eye: { x: 0.4, y: -0.022, size: 0.015 }, mouth: { x: 0.44, y: 0.034, lips: true }, gill: 0.245,
    tail: { shape: 'point', long: 0.19, tall: 0.05 },
    fins: [
      { on: 'back', from: 0.21, to: 0.13, edge: [[0.35, 0.115], [0.8, 0.09], [1.3, 0.03]] },
      { on: 'back', from: 0.05, to: -0.33, edge: [[0.06, 0.03], [0.5, 0.044], [1.04, 0.026]] },
      { on: 'belly', from: 0.04, to: -0.33, edge: [[0.06, 0.03], [0.5, 0.044], [1.04, 0.026]] },
    ],
    sideFin: { x: 0.235, y: 0.055, long: 0.13, wide: 0.05, turn: 0.35 },
    bellyFin: { x: 0.08, long: 0.075, wide: 0.036 },
    whiskers: [
      { x: 0.475, y: -0.012, long: 0.1, droop: -0.035 }, { x: 0.48, y: 0.02, long: 0.13, droop: 0.05 },
      { x: 0.46, y: 0.042, long: 0.11, droop: 0.055 }, { x: 0.44, y: 0.052, long: 0.08, droop: 0.05 },
    ],
    markings: (brush, body) => {
      for (const at of [0.34, 0.58]) sideLine(brush, body, 0.34, -0.33, at, 0.01, 'rgba(214, 198, 160, 0.42)', 0.005);
    },
  },

  // Bandang: the milkfish, a slim silver swimmer with a huge forked tail.
  bandang: {
    back: '#5d7c80', side: '#d3dedd', belly: '#fcfcf8', fin: '#93a19c',
    top: [[0.465, 0.03], [0.38, 0.064], [0.26, 0.096], [0.1, 0.112], [-0.08, 0.09], [-0.22, 0.05], [-0.33, 0.026]],
    bottom: [[0.465, 0.032], [0.38, 0.066], [0.26, 0.1], [0.1, 0.116], [-0.08, 0.092], [-0.22, 0.05], [-0.33, 0.026]],
    nose: 0.004, eye: { x: 0.4, y: -0.008, size: 0.031 }, mouth: { x: 0.468, y: 0.014 }, gill: 0.28,
    tail: { shape: 'forked', long: 0.29, tall: 0.235, tip: '#3a4a4a' },
    fins: [
      { on: 'back', from: 0.08, to: -0.05, edge: [[0.35, 0.14], [0.6, 0.075], [1.2, 0.03]], tip: '#3a4a4a' },
      { on: 'belly', from: -0.18, to: -0.25, edge: [[0.45, 0.06], [0.8, 0.035], [1.25, 0.014]] },
    ],
    sideFin: { x: 0.26, y: 0.06, long: 0.13, wide: 0.038, turn: 0.3 },
    bellyFin: { x: -0.01, long: 0.085, wide: 0.034 },
    scales: { size: 0.028, color: '#8fa5a4' },
  },

  // Gagok: a giant sea catfish, heavy and golden brown, with a rough shield on its head.
  gagok: {
    back: '#5d5536', side: '#a3966a', belly: '#f0e8cc', fin: '#6b6040',
    top: [[0.475, 0.032], [0.4, 0.07], [0.3, 0.118], [0.17, 0.148], [0, 0.132], [-0.18, 0.076], [-0.33, 0.038]],
    bottom: [[0.475, 0.044], [0.4, 0.088], [0.28, 0.126], [0.1, 0.142], [-0.08, 0.11], [-0.22, 0.06], [-0.33, 0.036]],
    nose: 0.01, eye: { x: 0.395, y: -0.014, size: 0.017 }, mouth: { x: 0.415, y: 0.046, lips: true }, gill: 0.255,
    tail: { shape: 'forked', long: 0.23, tall: 0.185 },
    fins: [
      { on: 'back', from: 0.18, to: 0.07, edge: [[0.3, 0.14], [0.75, 0.09], [1.3, 0.03]] },
      { on: 'back', from: -0.13, to: -0.21, edge: [[0.45, 0.055], [1.3, 0.035]], color: '#39331f' },
      { on: 'belly', from: -0.09, to: -0.21, edge: [[0.45, 0.085], [0.8, 0.055], [1.2, 0.02]] },
    ],
    sideFin: { x: 0.24, y: 0.07, long: 0.17, wide: 0.048, turn: 0.35 },
    bellyFin: { x: 0, long: 0.09, wide: 0.042 },
    whiskers: [{ x: 0.465, y: 0.014, long: 0.27, droop: 0.07 }, { x: 0.44, y: 0.054, long: 0.14, droop: 0.06 }],
    markings: (brush, body) => {
      for (let i = 0; i < 26; i++) {
        const x = 0.4 - spread(i) * 0.22;
        dot(brush, x, body.top(x) * (0.45 + spread(i + 60) * 0.45), 0.0055, 'rgba(56, 48, 26, 0.55)');
      }
      sideLine(brush, body, 0.24, -0.33, 0.42, 0.008, 'rgba(252, 244, 208, 0.45)');
    },
  },

  // Yu Kemejan: a wedgefish. A flat, pointed head like a ray, a back and tail like a shark, and white spots.
  'yu-kemejan': {
    back: '#7a7a62', side: '#aaa88a', belly: '#f4f1e2', fin: '#858468',
    top: [[0.47, 0.012], [0.4, 0.028], [0.3, 0.06], [0.16, 0.084], [0, 0.08], [-0.18, 0.05], [-0.33, 0.028]],
    bottom: [[0.47, 0.018], [0.4, 0.034], [0.28, 0.052], [0.12, 0.06], [-0.04, 0.054], [-0.2, 0.036], [-0.33, 0.024]],
    nose: 0.016, eye: { x: 0.35, y: -0.018, size: 0.014, color: '#d8d2ae' }, mouth: { x: 0.375, y: 0.034 }, gill: 0.22,
    tail: { shape: 'shark', long: 0.2, tall: 0.17 },
    fins: [
      { on: 'back', from: 0.04, to: -0.07, edge: [[0.45, 0.09], [0.95, 0.165], [1.12, 0.155], [1.02, 0.07], [1.2, 0.015]] },
      { on: 'back', from: -0.17, to: -0.24, edge: [[0.5, 0.065], [1, 0.115], [1.2, 0.105], [1.1, 0.045], [1.3, 0.012]] },
    ],
    sideFin: { x: 0.3, y: 0.03, long: 0.3, wide: 0.13, turn: 0.36 },
    bellyFin: { x: -0.03, long: 0.12, wide: 0.06, turn: 0.4 },
    isShark: true,
    markings: (brush, body) => {
      spots(brush, body, 44, 0.55, 0.0085, 'rgba(248, 246, 230, 0.9)', 0.3);
      dot(brush, 0.245, -0.012, 0.021, '#2b2a20');
      for (let i = 0; i < 4; i++) dot(brush, 0.245 + Math.cos(i * 1.57 + 0.7) * 0.034, -0.012 + Math.sin(i * 1.57 + 0.7) * 0.03, 0.0075, '#fbf9ec');
    },
  },

  // Yu Gergaji: a sawfish, a ray with the body of a shark and a saw for a nose.
  'yu-gergaji': {
    back: '#6b6a50', side: '#a39e7c', belly: '#f2eeda', fin: '#77745a',
    top: [[0.45, 0.03], [0.38, 0.046], [0.28, 0.068], [0.14, 0.088], [-0.02, 0.08], [-0.18, 0.05], [-0.33, 0.028]],
    bottom: [[0.45, 0.026], [0.38, 0.04], [0.28, 0.052], [0.12, 0.062], [-0.04, 0.056], [-0.2, 0.036], [-0.33, 0.024]],
    nose: 0.004, eye: { x: 0.37, y: -0.018, size: 0.014, color: '#ddd29a' }, mouth: { x: 0.375, y: 0.032 }, gill: 0.22, bill: 0.18, isSaw: true,
    tail: { shape: 'shark', long: 0.2, tall: 0.18 },
    fins: [
      { on: 'back', from: 0.08, to: -0.03, edge: [[0.45, 0.08], [0.95, 0.15], [1.1, 0.14], [1.02, 0.06], [1.2, 0.015]] },
      { on: 'back', from: -0.16, to: -0.24, edge: [[0.45, 0.07], [0.95, 0.13], [1.12, 0.12], [1.05, 0.05], [1.25, 0.012]] },
    ],
    sideFin: { x: 0.27, y: 0.034, long: 0.25, wide: 0.12, turn: 0.4 },
    bellyFin: { x: -0.02, long: 0.11, wide: 0.055, turn: 0.42 },
    isShark: true,
    markings: (brush, body) => sideLine(brush, body, 0.36, -0.33, 0.3, 0.012, 'rgba(236, 228, 188, 0.35)', 0.006),
  },
};
