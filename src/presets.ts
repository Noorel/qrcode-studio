import type { State } from './state';

export type StyleKeys =
  | 'shape'
  | 'dots'
  | 'dotsFill'
  | 'dotsColor'
  | 'dotsColor2'
  | 'gradRotation'
  | 'cornerSquare'
  | 'cornerSquareColor'
  | 'cornerDot'
  | 'cornerDotColor'
  | 'bgColor'
  | 'iconColor'
  | 'iconBg'
  | 'frameColor'
  | 'frameTextColor';

export interface Preset {
  name: string;
  swatch: string;
  style: Pick<State, StyleKeys>;
}

export const PRESETS: readonly Preset[] = [
  {
    name: 'Encre',
    swatch: '#14162b',
    style: {
      shape: 'square',
      dots: 'square',
      dotsFill: 'solid',
      dotsColor: '#14162b',
      dotsColor2: '#14162b',
      gradRotation: 0,
      cornerSquare: 'square',
      cornerSquareColor: '#14162b',
      cornerDot: 'square',
      cornerDotColor: '#14162b',
      bgColor: '#ffffff',
      iconColor: '#ffffff',
      iconBg: '#14162b',
      frameColor: '#14162b',
      frameTextColor: '#ffffff',
    },
  },
  {
    name: 'Cobalt',
    swatch: 'linear-gradient(135deg,#14162b,#3446e8)',
    style: {
      shape: 'square',
      dots: 'rounded',
      dotsFill: 'linear',
      dotsColor: '#14162b',
      dotsColor2: '#3446e8',
      gradRotation: 45,
      cornerSquare: 'extra-rounded',
      cornerSquareColor: '#3446e8',
      cornerDot: 'dot',
      cornerDotColor: '#14162b',
      bgColor: '#ffffff',
      iconColor: '#ffffff',
      iconBg: '#3446e8',
      frameColor: '#3446e8',
      frameTextColor: '#ffffff',
    },
  },
  {
    name: 'Lagon',
    swatch: 'linear-gradient(135deg,#0b7a75,#1a8fc0)',
    style: {
      shape: 'square',
      dots: 'extra-rounded',
      dotsFill: 'linear',
      dotsColor: '#0b6e69',
      dotsColor2: '#1a7fb0',
      gradRotation: 120,
      cornerSquare: 'extra-rounded',
      cornerSquareColor: '#0b6e69',
      cornerDot: 'rounded',
      cornerDotColor: '#1a7fb0',
      bgColor: '#f1fbfa',
      iconColor: '#ffffff',
      iconBg: '#0b7a75',
      frameColor: '#0b6e69',
      frameTextColor: '#f1fbfa',
    },
  },
  {
    name: 'Néon',
    swatch: 'radial-gradient(#ff4fb8,#38bdf8)',
    style: {
      shape: 'square',
      dots: 'dots',
      dotsFill: 'radial',
      dotsColor: '#ff4fb8',
      dotsColor2: '#38bdf8',
      gradRotation: 0,
      cornerSquare: 'dot',
      cornerSquareColor: '#ff4fb8',
      cornerDot: 'dot',
      cornerDotColor: '#38bdf8',
      bgColor: '#0d0f1a',
      iconColor: '#0d0f1a',
      iconBg: '#ff4fb8',
      frameColor: '#ff4fb8',
      frameTextColor: '#0d0f1a',
    },
  },
  {
    name: 'Terracotta',
    swatch: 'linear-gradient(135deg,#7a3418,#c9661f)',
    style: {
      shape: 'square',
      dots: 'classy-rounded',
      dotsFill: 'linear',
      dotsColor: '#7a3418',
      dotsColor2: '#b5561a',
      gradRotation: 90,
      cornerSquare: 'classy',
      cornerSquareColor: '#7a3418',
      cornerDot: 'classy',
      cornerDotColor: '#b5561a',
      bgColor: '#fff8ef',
      iconColor: '#fff8ef',
      iconBg: '#b5561a',
      frameColor: '#7a3418',
      frameTextColor: '#fff8ef',
    },
  },
  {
    name: 'Menthe',
    swatch: '#1f8a4c',
    style: {
      shape: 'square',
      dots: 'classy',
      dotsFill: 'solid',
      dotsColor: '#16603a',
      dotsColor2: '#16603a',
      gradRotation: 0,
      cornerSquare: 'extra-rounded',
      cornerSquareColor: '#1f8a4c',
      cornerDot: 'square',
      cornerDotColor: '#16603a',
      bgColor: '#effaf3',
      iconColor: '#ffffff',
      iconBg: '#1f8a4c',
      frameColor: '#16603a',
      frameTextColor: '#effaf3',
    },
  },
  {
    name: 'Médaillon',
    swatch: 'conic-gradient(#e11d48,#7c3aed,#e11d48)',
    style: {
      shape: 'circle',
      dots: 'dots',
      dotsFill: 'linear',
      dotsColor: '#be123c',
      dotsColor2: '#6d28d9',
      gradRotation: 135,
      cornerSquare: 'extra-rounded',
      cornerSquareColor: '#be123c',
      cornerDot: 'dot',
      cornerDotColor: '#6d28d9',
      bgColor: '#ffffff',
      iconColor: '#ffffff',
      iconBg: '#be123c',
      frameColor: '#be123c',
      frameTextColor: '#ffffff',
    },
  },
  {
    name: 'Craie',
    swatch: '#262838',
    style: {
      shape: 'square',
      dots: 'rounded',
      dotsFill: 'solid',
      dotsColor: '#f2f2f5',
      dotsColor2: '#f2f2f5',
      gradRotation: 0,
      cornerSquare: 'extra-rounded',
      cornerSquareColor: '#ffd166',
      cornerDot: 'rounded',
      cornerDotColor: '#f2f2f5',
      bgColor: '#262838',
      iconColor: '#262838',
      iconBg: '#ffd166',
      frameColor: '#ffd166',
      frameTextColor: '#262838',
    },
  },
];
