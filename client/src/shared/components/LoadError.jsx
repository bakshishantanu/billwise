import { Alert, Button, Stack, Text } from '@mantine/core';
import { CircleAlert } from 'lucide-react';

/**
 * Says what went wrong, in the server's words, and offers to try again.
 * @param {{ error: Error, onRetry: () => unknown }} props
 */
export function LoadError({ error, onRetry }) {
  return (
    <Alert color="red" icon={<CircleAlert aria-hidden />} title="This couldn't be loaded">
      <Stack gap="sm" align="flex-start">
        <Text size="sm">{error.message}</Text>
        <Button variant="default" size="xs" onClick={() => onRetry()}>
          Try again
        </Button>
      </Stack>
    </Alert>
  );
}
