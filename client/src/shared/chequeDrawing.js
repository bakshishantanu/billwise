import { FIELD, heightAt, RIBBONS } from './chequePattern.js';

/** Pixels from one point of a thread to the next. */
const STEP = 10;
/** Milliseconds between two pictures: threads this slow look the same at 60 a second, for twice the work. */
const PAUSE = 1000 / 30;
/** How far around the pointer the threads make room for it, in pixels, and how much. */
const ROOM = 110;
const GIVE = 0.55;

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
  // Where the pointer is, and how much the threads mind it by now: 0 to 1.
  const pointer = { x: 0, y: 0, near: false, felt: 0 };

  function draw() {
    const seconds = lessMotion.matches ? 0 : performance.now() / 1000;
    const scale = Math.max(width / FIELD.width, height / FIELD.height);
    const left = (width - FIELD.width * scale) / 2;
    const top = (height - FIELD.height * scale) / 2;
    pointer.felt += ((pointer.near ? 1 : 0) - pointer.felt) * 0.12;

    context.clearRect(0, 0, width, height);
    for (const ribbon of RIBBONS) {
      context.globalAlpha = ribbon.ink;
      for (let strand = 0; strand < ribbon.strands; strand += 1) {
        context.beginPath();
        for (let x = 0; x <= width + STEP; x += STEP) {
          const y = top + heightAt(ribbon, strand, (x - left) / scale, seconds) * scale;
          const away = y - pointer.y;
          const give = pointer.felt * GIVE * Math.exp(-((x - pointer.x) ** 2 + away ** 2) / ROOM ** 2);
          context.lineTo(x, y + away * give);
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

  /** @param {PointerEvent} event */
  function feel({ clientX, clientY }) {
    const box = canvas.getBoundingClientRect();
    pointer.x = clientX - box.left;
    pointer.y = clientY - box.top;
    pointer.near = pointer.x > 0 && pointer.x < box.width && pointer.y > 0 && pointer.y < box.height;
  }

  const size = new ResizeObserver(fit);
  const sight = new IntersectionObserver(([{ isIntersecting }]) => {
    inSight = isIntersecting;
    keepGoing();
  });
  size.observe(canvas);
  sight.observe(canvas);
  lessMotion.addEventListener('change', keepGoing);
  addEventListener('pointermove', feel, { passive: true });
  return () => {
    cancelAnimationFrame(frame);
    size.disconnect();
    sight.disconnect();
    lessMotion.removeEventListener('change', keepGoing);
    removeEventListener('pointermove', feel);
  };
}
