import { Anchor, Group } from '@mantine/core';
import { canApproveSubstitutes } from '../permissions.js';
import { useMe } from '../useSignedIn.js';
import { OnwardLink } from './PageLink.jsx';

/**
 * From parts that came instead of the ordered one to the form that approves
 * them, filled in: one link per part.
 * @param {{ soNumber: string, soLine: number, parts?: string[], mt?: import('@mantine/core').MantineSpacing | 0 }} props
 *   no `parts` when goods are held for another reason
 */
export function ApproveLinks({ soNumber, soLine, parts, mt = 'xs' }) {
  const { data: user } = useMe();
  if (parts === undefined || !canApproveSubstitutes(user?.role)) {
    return null;
  }
  return (
    <Group gap="md" mt={mt}>
      {parts.map((part) => (
        <Anchor
          key={part}
          component={OnwardLink}
          to={`/substitutions?${new URLSearchParams({ order: soNumber, line: String(soLine), part })}`}
          size="sm"
          fw={600}
          underline="always"
        >
          Record approval of {part}
        </Anchor>
      ))}
    </Group>
  );
}
