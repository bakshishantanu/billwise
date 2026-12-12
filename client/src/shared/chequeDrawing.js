import { FIELD, heightAt, RIBBONS } from './chequePattern.js';

/** Pixels from one point of a thread to the next. */
const STEP = 10;
/** Milliseconds between two pictures. At 30 a second the threads visibly hop; a fast screen asks for more than anyone sees. */
const PAUSE = 1000 / 60;

const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');

/**
 * Draws the cheque pattern on a canvas and keeps it moving for as long as it is
 * in sight; once and for all for people who ask for less motion.
 * @param {HTMLCanvasElement} canvas
 * @returns {() => void} stops it
 */
export function keepDrawing(canvas) {
  const context = canvas.getContext('2d');
  if (!context) {
    return () => {};
  }
  let ink = context.createLinearGradient(0, 0, 0, 0);
  let width = 0;
  let height = 0;
  let frame = 0;
  let drawnAt = 0;
  let inSight = true;

  function draw() {
    const seconds = lessMotion.matches ? 0 : performance.now() / 1000;
    const scale = Math.max(width / FIELD.width, height / FIELD.height);
    const left = (width - FIELD.width * scale) / 2;
    const top = (height - FIELD.height * scale) / 2;

    context.clearRect(0, 0, width, height);
    for (const ribbon of RIBBONS) {
      context.globalAlpha = ribbon.ink;
      for (let strand = 0; strand < ribbon.strands; strand += 1) {
        context.beginPath();
        for (let x = 0; x <= width + STEP; x += STEP) {
          context.lineTo(x, top + heightAt(ribbon, strand, (x - left) / scale, seconds) * scale);
        }
        context.stroke();
      }
    }
    // Coloured all at once: threads that each run from colour to colour take five times the work.
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-in';
    context.fillStyle = ink;
    context.fillRect(0, 0, width, height);
    context.globalCompositeOperation = 'source-over';
  }

  function keepGoing(now = performance.now()) {
    cancelAnimationFrame(frame);
    // A little early is in time: frames do not come to the millisecond.
    if (now - drawnAt > PAUSE - 4) {
      drawnAt = now;
      draw();
    }
    if (inSight && !lessMotion.matches) {
      frame = requestAnimationFrame(keepGoing);
    }
  }

  /** Takes the size the canvas has on the page, which wipes it, and draws it again. */
  function fit() {
    ({ offsetWidth: width, offsetHeight: height } = canvas);
    // In a window that is about to open, there is nothing to draw on yet.
    if (width === 0) {
      return;
    }
    const sharpness = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * sharpness);
    canvas.height = Math.round(height * sharpness);
    context.scale(sharpness, sharpness);
    context.lineWidth = 0.9;
    ink = context.createLinearGradient(0, 0, width, 0);
    const style = getComputedStyle(canvas);
    for (const [at, tint] of ['rose', 'gold', 'mint'].entries()) {
      ink.addColorStop(at / 2, style.getPropertyValue(`--bw-tint-${tint}`));
    }
    draw();
  }

  const size = new ResizeObserver(fit);
  const sight = new IntersectionObserver(([{ isIntersecting }]) => {
    inSight = isIntersecting;
    keepGoing();
  });
  size.observe(canvas);
  sight.observe(canvas);
  lessMotion.addEventListener('change', keepGoing);
  return () => {
    cancelAnimationFrame(frame);
    size.disconnect();
    sight.disconnect();
    lessMotion.removeEventListener('change', keepGoing);
  };
}
