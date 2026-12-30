import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Merge conditional class names, letting later Tailwind utilities win. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** 1 -> "01", 12 -> "12" — used by the process timeline and card indices. */
export function pad(n: number) {
  return String(n).padStart(2, '0');
}
