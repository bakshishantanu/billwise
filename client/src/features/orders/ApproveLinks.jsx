import { Anchor, Group } from '@mantine/core';
import { PageLink } from '../../shared/components/PageLink.jsx';
import { canApproveSubstitutes } from '../../shared/permissions.js';
import { useMe } from '../../shared/useSignedIn.js';

/**
 * From parts that came instead of the ordered one to the form that approves them.
 * @param {{ soNumber: string, soLine: number, parts?: string[] }} props none when goods are held for another reason
 */
export function ApproveLinks({ soNumber, soLine, parts }) {
  const { data: user } = useMe();
  if (parts === undefined || !canApproveSubstitutes(user?.role)) {
    return null;
  }
  return (
    <Group gap="md" mt="xs">
      {parts.map((part) => (
        <Anchor
          key={part}
          component={PageLink}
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
