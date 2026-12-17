// Original six-eight nocturne. The four left-hand notes ring into each other
// beneath a deliberately sparse upper voice. Zero leaves a breath in the line.
export const winterBars = [
  [38, 45, 54, 57, 69, 73, 76], [35, 42, 50, 57, 78, 0, 76],
  [31, 38, 47, 54, 74, 71, 69], [33, 40, 49, 52, 73, 0, 0],
  [38, 45, 54, 61, 69, 73, 76], [42, 49, 57, 61, 81, 80, 76],
  [43, 50, 59, 62, 79, 78, 74], [33, 40, 49, 52, 76, 0, 73],
  [35, 42, 50, 57, 74, 78, 81], [42, 49, 57, 61, 80, 0, 76],
  [43, 50, 59, 62, 78, 76, 71], [38, 45, 54, 57, 69, 0, 0],
  [40, 47, 55, 62, 71, 74, 78], [43, 50, 59, 62, 79, 78, 74],
  [33, 40, 49, 52, 76, 73, 69], [38, 45, 54, 61, 74, 0, 0],
];

export const beat = 0.465;
/** @param {number} next @param {number} bar @param {(time:number,pitch:number,level:number,tail?:number)=>void} note */
export function scheduleWinterBar(next, bar, note) {
    const [bass, fifth, third, high, a, b, c] = winterBars[bar % winterBars.length];
    const alternate = bar % 4 === 2;
    note(next, bass, 0.102, 1.2);
    note(next + beat, fifth, 0.064);
    note(next + beat * 2.03, alternate ? high : third, 0.056);
    note(next + beat * 3.06, alternate ? third : high, 0.061);
    note(next + beat * 4.96, fifth + 12, 0.039, 0.7);
    note(next + 0.026, a, 0.092);
    if (b) note(next + beat * 2.48, b, 0.069);
    if (c) note(next + beat * 3.55, c, 0.076);
}
