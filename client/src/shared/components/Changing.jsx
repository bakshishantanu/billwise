import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import motion from '../motion.module.css';

/** Until the rows have faded; at once where nothing moves. @param {HTMLElement} place */
const rowsGone = (place) =>
  Promise.allSettled([...place.querySelectorAll('tbody')].flatMap((rows) => rows.getAnimations?.() ?? []).map(({ finished }) => finished));

/**
 * A list that can become another one, by a filter, an order or a page: the old
 * rows fade, and then the new ones appear under the same headings. The first
 * ones are simply there. The page keeps its place, also when the new list is
 * shorter.
 * @template Value
 * @param {{ value: Value, children: (shown: Value) => import('react').ReactNode }} props
 */
export function Changing({ value, children }) {
  const [shown, setShown] = useState(value);
  const place = useRef(/** @type {HTMLDivElement | null} */ (null));
  const scrolled = useRef(0);
  const leaving = value !== shown && shown !== undefined;

  if (shown === undefined && value !== undefined) {
    setShown(value);
  }

  useEffect(() => {
    let overtaken = false;
    if (leaving) {
      void rowsGone(place.current).then(() => {
        if (!overtaken) {
          scrolled.current = scrollY;
          setShown(value);
        }
      });
    }
    return () => {
      overtaken = true;
    };
  }, [leaving, value]);

  useLayoutEffect(() => {
    const { style } = place.current;
    style.minHeight = '';
    if (scrolled.current > 0) {
      const top = place.current.getBoundingClientRect().top + scrollY;
      style.minHeight = `${scrolled.current + innerHeight - top}px`;
      scrollTo(0, scrolled.current);
    }
  }, [shown]);

  return (
    <div ref={place} className={motion.changes} data-leaving={leaving || undefined}>
      {children(shown)}
    </div>
  );
}
