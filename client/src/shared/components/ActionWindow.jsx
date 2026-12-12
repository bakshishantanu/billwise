import { Modal } from '@mantine/core';

/**
 * Whether a button was pressed with Enter or Space: those count no clicks.
 * What the keyboard opens is simply there, without rising into place.
 * @param {import('react').MouseEvent} event
 */
export const isByKeyboard = (event) => event.detail === 0;

/**
 * A window in which something is sent to the server. It doesn't close by
 * accident, nor while the answer is on its way.
 * @param {{
 *   opened: boolean,
 *   onClose: () => void,
 *   title: string,
 *   size: string,
 *   still: boolean,
 *   sending: boolean,
 *   returnFocus?: boolean,
 *   children: import('react').ReactNode,
 * }} props `still` opens it without movement; `returnFocus` is false when something else takes the focus after it
 */
export const ActionWindow = ({ still, sending, ...window }) => (
  <Modal
    transitionProps={still ? { duration: 0 } : undefined}
    closeOnClickOutside={false}
    closeOnEscape={!sending}
    closeButtonProps={{ 'aria-label': 'Close', disabled: sending }}
    {...window}
  />
);
