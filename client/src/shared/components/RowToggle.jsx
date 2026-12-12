import { UnstyledButton } from '@mantine/core';
import { ChevronRight } from 'lucide-react';
import classes from './RowToggle.module.css';

/**
 * Opens and closes what a table row has to tell, in a row of its own below it.
 * @param {{ open: boolean, controls: string, onClick: () => void, children: import('react').ReactNode }} props
 *   `controls` is the id of what opens
 */
export const RowToggle = ({ open, controls, onClick, children }) => (
  <UnstyledButton className={classes.toggle} aria-expanded={open} aria-controls={open ? controls : undefined} onClick={onClick}>
    <ChevronRight size={16} aria-hidden />
    {children}
  </UnstyledButton>
);
