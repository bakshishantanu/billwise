import { Alert } from '@mantine/core';
import { CircleAlert } from 'lucide-react';

/** Something went wrong. @param {{ title: string, children?: import('react').ReactNode }} props */
export const Problem = ({ title, children }) => (
  <Alert color="red" icon={<CircleAlert aria-hidden />} title={title}>
    {children}
  </Alert>
);
