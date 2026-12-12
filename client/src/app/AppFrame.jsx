import { AppShell, Burger, Button, NavLink, Text } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { LogOut } from 'lucide-react';
import { Link, useMatch } from 'react-router';
import { ROLE_LABELS } from '../shared/labels.js';
import { endSession } from '../shared/session.js';
import classes from './AppFrame.module.css';
import { menuFor } from './pages.js';

/** @param {{ page: import('./pages.js').Page, onOpen: () => void }} props */
function MenuLink({ page, onOpen }) {
  const here = useMatch(page.path) !== null;
  // A list stays marked while one of its items is open; the start page is part of every address.
  const inside = useMatch({ path: page.path, end: false }) !== null && page.path !== '/';
  return (
    <NavLink
      component={Link}
      to={page.path}
      label={page.label}
      leftSection={page.icon && <page.icon size={18} strokeWidth={1.75} aria-hidden />}
      classNames={{ root: classes.link }}
      active={here || inside}
      aria-current={here ? 'page' : inside || undefined}
      onClick={onOpen}
    />
  );
}

/**
 * The menu of the user's role around every page. On a narrow screen it folds
 * away behind a button.
 * @param {{ user: import('../shared/queries.js').User, children: import('react').ReactNode }} props
 */
export function AppFrame({ user, children }) {
  const [menuOpen, menu] = useDisclosure(false);
  return (
    <AppShell
      header={{ height: { base: 52, md: 0 } }}
      navbar={{ width: 220, breakpoint: 'md', collapsed: { mobile: !menuOpen } }}
      padding={{ base: 'md', md: 'xl' }}
    >
      <AppShell.Header className={classes.header} hiddenFrom="md">
        <Burger opened={menuOpen} onClick={menu.toggle} size="sm" aria-label="Menu" />
        <span className={classes.name}>Billwise</span>
      </AppShell.Header>
      <AppShell.Navbar component="div" className={classes.menu}>
        <Text className={classes.name} visibleFrom="md" px="sm" pb="lg">
          Billwise
        </Text>
        <AppShell.Section grow component="nav" aria-label="Main menu">
          {menuFor(user.role).map((page) => (
            <MenuLink key={page.path} page={page} onOpen={menu.close} />
          ))}
        </AppShell.Section>
        <AppShell.Section>
          <Text size="sm" fw={600} px="sm">
            {user.name}
          </Text>
          <Text size="sm" c="dimmed" px="sm" mb="xs">
            {ROLE_LABELS[user.role]}
          </Text>
          <Button
            variant="subtle"
            fullWidth
            justify="flex-start"
            px="sm"
            leftSection={<LogOut size={18} strokeWidth={1.75} aria-hidden />}
            onClick={endSession}
          >
            Sign out
          </Button>
        </AppShell.Section>
      </AppShell.Navbar>
      <AppShell.Main className={classes.page}>{children}</AppShell.Main>
    </AppShell>
  );
}
