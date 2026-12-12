import { Button, Code, Text, UnstyledButton } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { ChevronDown } from 'lucide-react';
import { useRef } from 'react';
import { ROLE_LABELS } from '../../shared/labels.js';
import motion from '../../shared/motion.module.css';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from './demoAccounts.js';
import classes from './LoginPage.module.css';

/**
 * The demo users, folded away; choosing one fills the form.
 * @param {{ onChoose: (email: string, password: string) => void }} props
 */
export function DemoAccounts({ onChoose }) {
  const [open, { toggle, close }] = useDisclosure(false);
  const button = useRef(/** @type {HTMLButtonElement | null} */ (null));

  /** @param {string} email */
  function choose(email) {
    onChoose(email, DEMO_PASSWORD);
    close();
    button.current?.focus();
  }

  return (
    <div className={classes.demo}>
      <Button
        ref={button}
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
      <div id="demo-accounts" hidden={!open} className={motion.leaves}>
        <div data-folded={!open || undefined} className={motion.unfolds}>
          <div>
            <ul className={classes.accounts}>
              {DEMO_ACCOUNTS.map(({ name, email, role }) => (
                <li key={email}>
                  <UnstyledButton className={classes.account} onClick={() => choose(email)}>
                    <span>{name}</span> <span>{ROLE_LABELS[role]}</span>
                  </UnstyledButton>
                </li>
              ))}
            </ul>
            <Text size="sm" c="dimmed" px="0.625rem">
              Choose one to fill in the form. They all use the password <Code>{DEMO_PASSWORD}</Code>
            </Text>
          </div>
        </div>
      </div>
    </div>
  );
}
