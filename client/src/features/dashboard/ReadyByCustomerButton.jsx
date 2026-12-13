import { ActionIcon, Popover } from '@mantine/core';
import { useDebouncedCallback } from '@mantine/hooks';
import { ChartBarBig } from 'lucide-react';
import { useRef, useState } from 'react';
import { ReadyByCustomer } from './ReadyByCustomer.jsx';
import classes from './ReadyByCustomerButton.module.css';

/** Long enough to pass over the button, or over the gap to its panel. */
const PAUSE_MS = 150;

/**
 * Open while the mouse is on it, or until told otherwise after a press. A finger
 * and the keyboard can only press.
 */
function useHoverOrPress() {
  const [opened, setOpened] = useState(/** @type {'hover' | 'press' | null} */ (null));
  const follow = useDebouncedCallback(
    (/** @type {boolean} */ over) => setOpened((now) => (over ? (now ?? 'hover') : now === 'hover' ? null : now)),
    PAUSE_MS,
  );
  /** @param {boolean} over @returns {import('react').PointerEventHandler} */
  const whenMouse = (over) => (event) => event.pointerType === 'mouse' && follow(over);
  /** What is said outright overrules where the mouse just went. @param {typeof opened} next */
  function settle(next) {
    follow.cancel();
    setOpened(next);
  }
  return {
    opened: opened !== null,
    press: () => settle(opened === 'press' ? null : 'press'),
    close: () => settle(null),
    hover: { onPointerEnter: whenMouse(true), onPointerLeave: whenMouse(false) },
  };
}

/** A small button that shows whom to invoice first. */
export function ReadyByCustomerButton() {
  const { opened, press, close, hover } = useHoverOrPress();
  const button = useRef(/** @type {HTMLButtonElement | null} */ (null));

  /** @param {import('react').KeyboardEvent} event */
  function closeOnEscape(event) {
    if (event.key === 'Escape' && opened) {
      close();
      button.current.focus();
    }
  }

  /** It would cover what the keyboard goes on to. @param {import('react').FocusEvent} event */
  function closeBehind({ currentTarget, relatedTarget }) {
    if (relatedTarget && !currentTarget.contains(relatedTarget)) {
      close();
    }
  }

  return (
    <div {...hover} onKeyDown={closeOnEscape} onBlur={closeBehind}>
      {/* Right after its button, so that Tab leads into it. */}
      <Popover
        opened={opened}
        onDismiss={close}
        closeOnEscape={false}
        withinPortal={false}
        // On a small screen one scrolls past the button to read the rest.
        hideDetached={false}
        position="bottom-start"
        width="min(42rem, 100vw - 2rem)"
        shadow="md"
      >
        <Popover.Target>
          <ActionIcon ref={button} className={classes.button} aria-label="Ready to invoice, by customer" onClick={press}>
            <ChartBarBig size={18} aria-hidden />
          </ActionIcon>
        </Popover.Target>
        <Popover.Dropdown className={classes.panel}>
          <ReadyByCustomer />
        </Popover.Dropdown>
      </Popover>
    </div>
  );
}
