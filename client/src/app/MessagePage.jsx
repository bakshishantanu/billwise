import { Anchor, Stack, Text, Title } from '@mantine/core';
import { useOutletContext } from 'react-router';
import { PageLink } from '../shared/components/PageLink.jsx';
import { menuFor } from './pages.js';

/**
 * A page that only says something, with the way back to the user's first page.
 * @param {{ title: string, children: import('react').ReactNode }} props
 */
export function MessagePage({ title, children }) {
  /** @type {import('../shared/queries.js').User} */
  const { role } = useOutletContext();
  const [start] = menuFor(role);
  return (
    <Stack align="flex-start" gap="sm">
      <Title order={1}>{title}</Title>
      <Text>{children}</Text>
      <Anchor component={PageLink} to={start.path}>
        Go to {start.label}
      </Anchor>
    </Stack>
  );
}
