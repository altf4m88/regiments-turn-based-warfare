import { Nation } from '../game/types';

/**
 * Each army's colour, wherever it marks a side: British red, French blue, Prussian black,
 * Russian green, Austrian amber, Polish amaranth, Spanish yellow, Bavarian sky blue,
 * Saxon sea green, Swedish ultramarine, Portuguese terracotta, Danish plum and Neapolitan rose.
 * Any two may meet, so every pair was measured for telling apart, colour-blind players
 * included. The light ones (amber, yellow, sky blue, sea green, terracotta and rose) take dark ink
 * and a darker shade on pale grounds. Class names are written out so that Tailwind finds them.
 */
interface TeamColors {
  /** The colour itself: counters, map labels, capture rings and chart lines. */
  hex: string;
  /** Dark enough for text and thin marks on a pale ground. */
  onPale: string;
  /** What stands out against the colour: the edge round a mark. */
  ink: string;
  /** Regiments on the small map, and the ring round a commander's portrait. */
  mini: string;
  ring: string;
  /** Text on white, from strongest to softest. */
  dark: string;
  text: string;
  textSoft: string;
  /** Text on the dark panels of the battlefield. */
  light: string;
  title: string;
  /** A counter on the flat map, and the marks on tiles an army holds. */
  unit: string;
  ring40: string;
  ring60: string;
  ring80: string;
  /** Panels: a small label, a dispatch's border, an archived dispatch, a chosen option. */
  chip: string;
  edge: string;
  archive: string;
  pick: string;
}

export const TEAM: Record<Nation, TeamColors> = {
  british: {
    hex: '#dc2626', onPale: '#dc2626', ink: '#ffffff', mini: '#b91c1c', ring: '#b91c1c',
    dark: 'text-red-800', text: 'text-red-700', textSoft: 'text-red-600', light: 'text-red-300', title: 'text-red-200',
    unit: 'bg-red-600 border-red-900 text-white', ring40: 'border-red-500/40', ring60: 'border-red-500/60', ring80: 'border-red-500/80',
    chip: 'bg-red-100', edge: 'border-red-700', archive: 'border-red-500 bg-red-50/50', pick: 'border-red-700 bg-red-50 text-red-900',
  },
  french: {
    hex: '#2563eb', onPale: '#2563eb', ink: '#ffffff', mini: '#1d4ed8', ring: '#1d4ed8',
    dark: 'text-blue-800', text: 'text-blue-700', textSoft: 'text-blue-600', light: 'text-blue-300', title: 'text-blue-200',
    unit: 'bg-blue-600 border-blue-900 text-white', ring40: 'border-blue-500/40', ring60: 'border-blue-500/60', ring80: 'border-blue-500/80',
    chip: 'bg-blue-100', edge: 'border-blue-700', archive: 'border-blue-500 bg-blue-50/50', pick: 'border-blue-700 bg-blue-50 text-blue-900',
  },
  prussian: {
    hex: '#27272a', onPale: '#27272a', ink: '#ffffff', mini: '#18181b', ring: '#3f3f46',
    dark: 'text-zinc-900', text: 'text-zinc-900', textSoft: 'text-zinc-700', light: 'text-zinc-300', title: 'text-zinc-200',
    unit: 'bg-zinc-800 border-black text-white', ring40: 'border-zinc-800/40', ring60: 'border-zinc-800/60', ring80: 'border-zinc-800/80',
    chip: 'bg-zinc-300', edge: 'border-zinc-800', archive: 'border-zinc-700 bg-zinc-100/50', pick: 'border-zinc-800 bg-zinc-100 text-zinc-900',
  },
  russian: {
    hex: '#15803d', onPale: '#15803d', ink: '#ffffff', mini: '#166534', ring: '#15803d',
    dark: 'text-green-800', text: 'text-green-800', textSoft: 'text-green-700', light: 'text-green-300', title: 'text-green-200',
    unit: 'bg-green-700 border-green-950 text-white', ring40: 'border-green-700/40', ring60: 'border-green-700/60', ring80: 'border-green-700/80',
    chip: 'bg-green-100', edge: 'border-green-700', archive: 'border-green-600 bg-green-50/50', pick: 'border-green-700 bg-green-50 text-green-900',
  },
  austrian: {
    hex: '#f59e0b', onPale: '#b45309', ink: '#141414', mini: '#f59e0b', ring: '#d97706',
    dark: 'text-amber-900', text: 'text-amber-800', textSoft: 'text-amber-700', light: 'text-amber-300', title: 'text-amber-200',
    unit: 'bg-amber-500 border-amber-950 text-[#141414]', ring40: 'border-amber-700/40', ring60: 'border-amber-700/60', ring80: 'border-amber-700/80',
    chip: 'bg-amber-200', edge: 'border-amber-600', archive: 'border-amber-500 bg-amber-50/50', pick: 'border-amber-600 bg-amber-50 text-amber-950',
  },
  polish: {
    hex: '#a21caf', onPale: '#a21caf', ink: '#ffffff', mini: '#86198f', ring: '#a21caf',
    dark: 'text-fuchsia-900', text: 'text-fuchsia-800', textSoft: 'text-fuchsia-700', light: 'text-fuchsia-300', title: 'text-fuchsia-200',
    unit: 'bg-fuchsia-700 border-fuchsia-950 text-white', ring40: 'border-fuchsia-700/40', ring60: 'border-fuchsia-700/60', ring80: 'border-fuchsia-700/80',
    chip: 'bg-fuchsia-100', edge: 'border-fuchsia-700', archive: 'border-fuchsia-600 bg-fuchsia-50/50', pick: 'border-fuchsia-700 bg-fuchsia-50 text-fuchsia-900',
  },
  spanish: {
    hex: '#fde047', onPale: '#a16207', ink: '#141414', mini: '#fde047', ring: '#eab308',
    dark: 'text-yellow-900', text: 'text-yellow-800', textSoft: 'text-yellow-700', light: 'text-yellow-300', title: 'text-yellow-200',
    unit: 'bg-yellow-300 border-yellow-950 text-[#141414]', ring40: 'border-yellow-700/40', ring60: 'border-yellow-700/60', ring80: 'border-yellow-700/80',
    chip: 'bg-yellow-200', edge: 'border-yellow-500', archive: 'border-yellow-400 bg-yellow-50/50', pick: 'border-yellow-500 bg-yellow-50 text-yellow-950',
  },
  bavarian: {
    hex: '#38bdf8', onPale: '#0369a1', ink: '#141414', mini: '#38bdf8', ring: '#0ea5e9',
    dark: 'text-sky-900', text: 'text-sky-800', textSoft: 'text-sky-700', light: 'text-sky-300', title: 'text-sky-200',
    unit: 'bg-sky-400 border-sky-950 text-[#141414]', ring40: 'border-sky-700/40', ring60: 'border-sky-700/60', ring80: 'border-sky-700/80',
    chip: 'bg-sky-200', edge: 'border-sky-600', archive: 'border-sky-400 bg-sky-50/50', pick: 'border-sky-600 bg-sky-50 text-sky-950',
  },
  saxon: {
    hex: '#99f6e4', onPale: '#0f766e', ink: '#141414', mini: '#99f6e4', ring: '#2dd4bf',
    dark: 'text-teal-900', text: 'text-teal-800', textSoft: 'text-teal-700', light: 'text-teal-300', title: 'text-teal-200',
    unit: 'bg-teal-200 border-teal-950 text-[#141414]', ring40: 'border-teal-700/40', ring60: 'border-teal-700/60', ring80: 'border-teal-700/80',
    chip: 'bg-teal-200', edge: 'border-teal-500', archive: 'border-teal-400 bg-teal-50/50', pick: 'border-teal-500 bg-teal-50 text-teal-950',
  },
  swedish: {
    hex: '#210784', onPale: '#210784', ink: '#ffffff', mini: '#210784', ring: '#3a1fa8',
    dark: 'text-indigo-950', text: 'text-indigo-900', textSoft: 'text-indigo-800', light: 'text-indigo-300', title: 'text-indigo-200',
    unit: 'bg-[#210784] border-[#0f0340] text-white', ring40: 'border-[#210784]/40', ring60: 'border-[#210784]/60', ring80: 'border-[#210784]/80',
    chip: 'bg-indigo-200', edge: 'border-[#210784]', archive: 'border-indigo-800 bg-indigo-50/50', pick: 'border-[#210784] bg-indigo-50 text-indigo-950',
  },
  portuguese: {
    hex: '#dfada4', onPale: '#a35b4b', ink: '#141414', mini: '#dfada4', ring: '#c0826f',
    dark: 'text-[#5c2e22]', text: 'text-[#7a4031]', textSoft: 'text-[#94513f]', light: 'text-[#e9c3bb]', title: 'text-[#f2d9d3]',
    unit: 'bg-[#dfada4] border-[#46221a] text-[#141414]', ring40: 'border-[#a35b4b]/40', ring60: 'border-[#a35b4b]/60', ring80: 'border-[#a35b4b]/80',
    chip: 'bg-[#f1d5cf]', edge: 'border-[#b9705f]', archive: 'border-[#cf9386] bg-[#fbf2f0]/50', pick: 'border-[#b9705f] bg-[#fbf2f0] text-[#5c2e22]',
  },
  danish: {
    hex: '#683b5e', onPale: '#683b5e', ink: '#ffffff', mini: '#683b5e', ring: '#7d4a72',
    dark: 'text-[#41213a]', text: 'text-[#5a3051]', textSoft: 'text-[#734468]', light: 'text-[#d6b3cd]', title: 'text-[#e6cfe0]',
    unit: 'bg-[#683b5e] border-[#2e1529] text-white', ring40: 'border-[#683b5e]/40', ring60: 'border-[#683b5e]/60', ring80: 'border-[#683b5e]/80',
    chip: 'bg-[#e8d5e2]', edge: 'border-[#683b5e]', archive: 'border-[#8d5f82] bg-[#f8f1f6]/50', pick: 'border-[#683b5e] bg-[#f8f1f6] text-[#41213a]',
  },
  neapolitan: {
    hex: '#e452a7', onPale: '#be2f86', ink: '#141414', mini: '#e452a7', ring: '#db2777',
    dark: 'text-pink-900', text: 'text-pink-800', textSoft: 'text-pink-700', light: 'text-pink-300', title: 'text-pink-200',
    unit: 'bg-[#e452a7] border-pink-950 text-[#141414]', ring40: 'border-pink-600/40', ring60: 'border-pink-600/60', ring80: 'border-pink-600/80',
    chip: 'bg-pink-200', edge: 'border-pink-600', archive: 'border-pink-500 bg-pink-50/50', pick: 'border-pink-600 bg-pink-50 text-pink-950',
  },
};
