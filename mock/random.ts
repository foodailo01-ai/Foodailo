export function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const nowIso = () => new Date().toISOString();

export function minutesAgo(min: number) {
  return new Date(Date.now() - min * 60_000).toISOString();
}

export function hoursAgo(h: number) {
  return minutesAgo(h * 60);
}

export function daysAgo(d: number) {
  return new Date(Date.now() - d * 86_400_000).toISOString();
}

export function daysAhead(d: number) {
  return new Date(Date.now() + d * 86_400_000).toISOString();
}

let idCounter = 0;
export function uid(prefix: string) {
  idCounter += 1;
  const rand = Math.floor(Math.random() * 1e6)
    .toString(36)
    .padStart(4, "0");
  return `${prefix}_${Date.now().toString(36)}${idCounter}${rand}`;
}

export function pick<T>(rand: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rand() * arr.length)];
}

export function intBetween(rand: () => number, min: number, max: number) {
  return Math.floor(rand() * (max - min + 1)) + min;
}

export function round1(n: number) {
  return Math.round(n * 10) / 10;
}

export function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export function formatNPR(n: number) {
  return "Rs. " + Math.round(n).toLocaleString("en-IN");
}