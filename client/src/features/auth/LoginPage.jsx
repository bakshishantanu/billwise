import { Alert, Button, Paper, PasswordInput, Stack, Text, TextInput, Title } from '@mantine/core';
import { CircleAlert } from 'lucide-react';
import { useState } from 'react';
import { ChequeLines } from '../../shared/components/ChequeLines.jsx';
import { Notice } from '../../shared/components/Notice.jsx';
import motion from '../../shared/motion.module.css';
import { DemoAccounts } from './DemoAccounts.jsx';
import classes from './LoginPage.module.css';
import { useSignIn } from './useSignIn.js';

/** @param {{ expired: boolean }} props `expired` when the server ended the last session */
export function LoginPage({ expired }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const signIn = useSignIn();

  /** @param {import('react').FormEvent<HTMLFormElement>} event */
  function handleSubmit(event) {
    event.preventDefault();
    signIn.mutate({ email, password });
  }

  /**
   * @param {string} demoEmail
   * @param {string} demoPassword
   */
  function fillIn(demoEmail, demoPassword) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    signIn.reset();
  }

  return (
    <main className={classes.page}>
      <ChequeLines className={`${classes.lines} ${motion.printed}`} />
      <Paper className={classes.card}>
        <form onSubmit={handleSubmit}>
          <Stack>
            <div>
              <Title order={1}>Billwise</Title>
              <Text c="dimmed">Sign in to see what can be invoiced today.</Text>
            </div>
            {expired && !signIn.error && (
              <Notice role="status">Your session has ended. Sign in again to go on.</Notice>
            )}
            {signIn.error && (
              <Alert color="red" icon={<CircleAlert aria-hidden />}>
                {signIn.error.message}
              </Alert>
            )}
            <TextInput
              label="Email"
              name="email"
              type="email"
              autoComplete="username"
              required
              withAsterisk={false}
              value={email}
              onChange={(event) => setEmail(event.currentTarget.value)}
            />
            <PasswordInput
              label="Password"
              name="password"
              autoComplete="current-password"
              required
              withAsterisk={false}
              value={password}
              onChange={(event) => setPassword(event.currentTarget.value)}
            />
            <Button type="submit" fullWidth loading={signIn.isPending}>
              Sign in
            </Button>
          </Stack>
        </form>
        <DemoAccounts onChoose={fillIn} />
      </Paper>
    </main>
  );
}
