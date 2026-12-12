import { Button } from '@mantine/core';
import { Nothing } from './Nothing.jsx';

/**
 * The address asks for a page after the last one, e.g. from an old link.
 * @param {{ page: number, onFirstPage: () => void }} props
 */
export const NoSuchPage = ({ page, onFirstPage }) => (
  <Nothing title={`There is no page ${page}`}>
    <Button variant="default" onClick={onFirstPage}>
      Show the first page
    </Button>
  </Nothing>
);
