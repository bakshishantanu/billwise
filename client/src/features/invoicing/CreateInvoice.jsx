import { Button, Modal, Tooltip, VisuallyHidden } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { useId, useState } from 'react';
import { InvoiceWindow } from './InvoiceWindow.jsx';
import { useIsCreating } from './useCreateInvoice.js';

/**
 * The button that invoices an order, and its window. When nothing can be
 * invoiced it stays in reach of mouse and keyboard, to say why.
 * @param {{ soNumber: string, blockedBy: string | null }} props
 */
export function CreateInvoice({ soNumber, blockedBy }) {
  const [opened, { open, close }] = useDisclosure(false);
  const [still, setStill] = useState(false);
  const sending = useIsCreating();
  const reasonId = useId();
  return (
    <>
      {blockedBy === null ? (
        <Button
          onClick={(event) => {
            // A press of Enter or Space counts no clicks: what the keyboard opens is simply there.
            setStill(event.detail === 0);
            open();
          }}
        >
          Create invoice
        </Button>
      ) : (
        <Tooltip label={blockedBy} events={{ hover: true, focus: true, touch: true }} multiline maw="20rem" position="bottom-end">
          <Button data-disabled aria-disabled aria-describedby={reasonId} onClick={(event) => event.preventDefault()}>
            Create invoice
          </Button>
        </Tooltip>
      )}
      {blockedBy !== null && <VisuallyHidden id={reasonId}>{blockedBy}</VisuallyHidden>}
      <Modal
        opened={opened}
        onClose={close}
        title={`New invoice for ${soNumber}`}
        size="50rem"
        transitionProps={still ? { duration: 0 } : undefined}
        closeOnClickOutside={false}
        closeOnEscape={!sending}
        closeButtonProps={{ 'aria-label': 'Close', disabled: sending }}
      >
        <InvoiceWindow soNumber={soNumber} onClose={close} />
      </Modal>
    </>
  );
}
