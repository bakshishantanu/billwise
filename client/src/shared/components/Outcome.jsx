import { useEffect, useRef } from 'react';
import { Notice } from './Notice.jsx';

/**
 * What a change just did. It takes the focus from the window that closed or the
 * button that was pressed, and a screen reader says `text`; `children` follow
 * it on screen only.
 * @param {{ text: string, children?: import('react').ReactNode }} props
 */
export function Outcome({ text, children }) {
  const outcome = useRef(/** @type {HTMLDivElement | null} */ (null));
  useEffect(() => outcome.current?.focus(), []);
  return (
    <div ref={outcome} tabIndex={-1} role="status" aria-label={text}>
      <Notice role="presentation">
        {text}
        {children && <> {children}</>}
      </Notice>
    </div>
  );
}
