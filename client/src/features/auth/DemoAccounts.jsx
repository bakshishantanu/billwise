import { Button, Code, Collapse, Text, UnstyledButton } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { ChevronDown } from 'lucide-react';
import { ROLE_LABELS } from '../../shared/labels.js';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from './demoAccounts.js';
import classes from './LoginPage.module.css';

/**
 * The demo users, folded away; choosing one fills the form.
 * @param {{ onChoose: (email: string, password: string) => void }} props
 */
export function DemoAccounts({ onChoose }) {
  const [open, { toggle }] = useDisclosure(false);
  return (
    <div className={classes.demo}>
      <Button
        variant="subtle"
        fullWidth
        justify="space-between"
        px="0.625rem"
        onClick={toggle}
        aria-expanded={open}
        aria-controls="demo-accounts"
        rightSection={<ChevronDown size={16} aria-hidden />}
      >
        Demo accounts
      </Button>
      <Collapse expanded={open} id="demo-accounts" keepMounted={false}>
        <ul className={classes.accounts}>
          {DEMO_ACCOUNTS.map(({ name, email, role }) => (
            <li key={email}>
              <UnstyledButton className={classes.account} onClick={() => onChoose(email, DEMO_PASSWORD)}>
                <span>{name}</span> <span>{ROLE_LABELS[role]}</span>
              </UnstyledButton>
            </li>
          ))}
        </ul>
        <Text size="sm" c="dimmed" px="0.625rem">
          Choose one to fill in the form. They all use the password <Code>{DEMO_PASSWORD}</Code>
        </Text>
      </Collapse>
    </div>
  );
}
