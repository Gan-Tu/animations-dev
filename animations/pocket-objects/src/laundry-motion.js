// One wash. The extra half-second at the end hides a fresh sock in the drum.
const smooth = (a, b, t) => {
  const v = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return v * v * (3 - 2 * v);
};
const tau = 2 * Math.PI;
export const spinEnd = 6.5;
export const splatTime = 7.93;
export const finishTime = 11.2;
export const clingTime = 8.84;

export function washAt(t) {
  const spin = smooth(0, spinEnd, t);
  const jolt = smooth(4.8, 6.86, t) - smooth(7.04, 7.31, t);
  const impact = t - splatTime;
  const fly = smooth(7.45, splatTime, t);
  const bounce = impact < 0 ? 0 : Math.cos(impact * 27) * Math.exp(-impact * 9);
  const slip = smooth(8.1, 9.56, t);
  const fall = smooth(9.55, 10.37, t);
  return {
    percentage: t >= 11.76 ? 0 : t >= 10.14 ? 100 : Math.floor(99 * Math.min(1, t / spinEnd)),
    drum: tau * (5 * spin + 2 * smooth(3, 7.14, t) + smooth(10.8, 12, t)),
    shake: jolt * Math.sin(t * 46),
    hop: jolt * Math.abs(Math.sin(t * 23)),
    door:
      smooth(7.04, 7.39, t) +
      0.09 * (smooth(7.2, 7.39, t) - smooth(7.39, 7.62, t)) -
      smooth(10.14, 10.93, t),
    fly,
    impact,
    bounce,
    slip,
    fall,
    replace: smooth(11, 11.78, t),
    duck: 0.028 * Math.sin((t * tau) / 3) + jolt * Math.sin(t * 23) * 0.13,
  };
}

// Moving the pointer around the seam between -π and π is still a short motion.
export const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
