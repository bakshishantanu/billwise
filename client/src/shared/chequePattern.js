/**
 * The fine-line pattern printed on bank cheques, set adrift: threads that swing
 * apart and meet again in knots, in ribbons that float one behind the other.
 * Only numbers here; `chequeDrawing.js` puts them on a canvas.
 */

/** The paper the pattern is worked out on. The canvas shows its middle, as large as fits. */
export const FIELD = { width: 1160, height: 214 };

/**
 * @typedef {object} Ribbon
 * @property {number} strands
 * @property {number} middle height it floats around
 * @property {number} reach how far its threads swing from there
 * @property {number} wave length of a swing, in radians for each unit of width
 * @property {number} fan how far the next thread lags behind, in radians
 * @property {number} speed of the swing, in radians a second
 * @property {number} knots how many times the threads meet across the paper
 * @property {number} drift of the knots, in radians a second; below zero they go left
 * @property {number} ink how strong its lines are, up to 1
 */

/** @type {Ribbon[]} from back to front */
export const RIBBONS = [
  { strands: 12, middle: 84, reach: 48, wave: 1 / 150, fan: 0.24, speed: -0.32, knots: 1.3, drift: 0.11, ink: 0.5 },
  { strands: 30, middle: 112, reach: 66, wave: 1 / 92, fan: 0.185, speed: 0.5, knots: 1.9, drift: -0.16, ink: 1 },
];

/**
 * How high a thread runs at `x`.
 * @param {Ribbon} ribbon
 * @param {number} strand
 * @param {number} x
 * @param {number} seconds
 */
export function heightAt({ middle, reach, wave, fan, speed, knots, drift }, strand, x, seconds) {
  const open = 0.14 + 0.86 * Math.sin((x / FIELD.width) * Math.PI * knots + 0.9 + seconds * drift) ** 2;
  const swing = Math.sin(x * wave + strand * fan + seconds * speed);
  const ripple = Math.sin(x / 31 - strand * 0.37 - seconds * speed * 1.4);
  const float = Math.sin(x / 310 + seconds * 0.21 + reach);
  return middle + float * 10 + open * (swing * reach + ripple * 7);
}
