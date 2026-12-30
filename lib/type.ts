/** The empty space Geist SemiBold leaves on the left of a capital or small letter, in em. */
const BEARING: Record<string, number> = { L: 0.08, M: 0.08, R: 0.08, F: 0.08, P: 0.08, U: 0.065, A: 0.019, T: 0.011, t: 0.045, m: 0.07, o: 0.039 };

/** Pulls a large line left so that its first letter, not the space beside it, meets the margin. */
export const flush = (line: string) => ({ marginLeft: `${-(BEARING[line[0]] ?? 0)}em` });
