import { Button, Stack, Text } from '@mantine/core';
import { Problem } from './Problem.jsx';

/**
 * Says what went wrong, in the server's words, and offers to try again.
 * @param {{ error: Error, onRetry: () => unknown }} props
 */
export function LoadError({ error, onRetry }) {
  return (
    <Problem title="This couldn’t be loaded">
      <Stack gap="sm" align="flex-start">
        <Text size="sm">{error.message}</Text>
        <Button variant="default" size="xs" onClick={() => onRetry()}>
          Try again
        </Button>
      </Stack>
    </Problem>
  );
}
