import { Alert } from '@mantine/core';
import { Info, TriangleAlert } from 'lucide-react';

/**
 * Something to know before going on; not an error.
 * @param {{ kind?: 'info' | 'warning', title?: string, role?: string, children: import('react').ReactNode }} props
 */
export const Notice = ({ kind = 'info', title, role, children }) => (
  <Alert
    color={kind === 'warning' ? 'gold' : 'ink'}
    icon={kind === 'warning' ? <TriangleAlert aria-hidden /> : <Info aria-hidden />}
    title={title}
    role={role}
  >
    {children}
  </Alert>
);
