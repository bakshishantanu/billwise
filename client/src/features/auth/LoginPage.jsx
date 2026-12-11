import { Button, Center, Paper, PasswordInput, Stack, Text, TextInput, Title } from '@mantine/core';

/** @param {import('react').FormEvent<HTMLFormElement>} event */
function handleSubmit(event) {
  // Sign-in is wired up with the auth feature; until then the form stays on the page.
  event.preventDefault();
}

export function LoginPage() {
  return (
    <Center mih="100vh" bg="gray.0">
      <Paper withBorder shadow="sm" p="xl" w={380}>
        <form onSubmit={handleSubmit}>
          <Stack>
            <div>
              <Title order={1}>Billwise</Title>
              <Text c="dimmed" size="sm">
                Sign in to see what can be invoiced today.
              </Text>
            </div>
            <TextInput label="Email" name="email" type="email" autoComplete="username" required />
            <PasswordInput label="Password" name="password" autoComplete="current-password" required />
            <Button type="submit" fullWidth>
              Sign in
            </Button>
          </Stack>
        </form>
      </Paper>
    </Center>
  );
}
