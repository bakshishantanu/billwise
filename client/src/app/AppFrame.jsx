import { AppShell, Burger, Button, NavLink, Text } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { LogOut } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { matchPath, ScrollRestoration, useLocation } from 'react-router';
import { PageLink } from '../shared/components/PageLink.jsx';
import { ROLE_LABELS } from '../shared/labels.js';
import { endSession } from '../shared/session.js';
import classes from './AppFrame.module.css';
import { menuFor } from './pages.js';

/**
 * The links to the pages of a menu. The mark of the open one slides from link to link.
 * @param {{ pages: import('./pages.js').Page[], onOpen: () => void }} props
 */
function MenuLinks({ pages, onOpen }) {
  const { pathname } = useLocation();
  // A list stays marked while one of its items is open. Every address is inside `/`, so that one must match whole.
  const open = pages.findIndex(({ path }) => matchPath({ path, end: path === '/' }, pathname));
  return (
    <div className={classes.links} style={{ '--open': open }}>
      {open !== -1 && <span className={classes.mark} />}
      {pages.map((page, at) => (
        <NavLink
          key={page.path}
          component={PageLink}
          to={page.path}
          label={page.label}
          leftSection={page.icon && <page.icon size={18} strokeWidth={1.75} aria-hidden />}
          classNames={{ root: classes.link }}
          active={at === open}
          aria-current={at === open ? 'page' : undefined}
          onClick={onOpen}
        />
      ))}
    </div>
  );
}

/** Opening another page takes the keyboard and the screen reader to it. The first page is left to the browser. */
function useFocusOnNewPage() {
  const main = useRef(/** @type {HTMLElement | null} */ (null));
  const { pathname } = useLocation();
  const lastPathname = useRef(pathname);
  useEffect(() => {
    if (lastPathname.current !== pathname) {
      lastPathname.current = pathname;
      main.current?.focus({ preventScroll: true });
    }
  }, [pathname]);
  return main;
}

/**
 * The menu of the user's role around every page. On a narrow screen it folds
 * away behind a button.
 * @param {{ user: import('../shared/queries.js').User, children: import('react').ReactNode }} props
 */
export function AppFrame({ user, children }) {
  const [menuOpen, menu] = useDisclosure(false);
  const main = useFocusOnNewPage();
  const { pathname } = useLocation();
  return (
    <AppShell
      header={{ height: { base: 52, md: 0 } }}
      navbar={{ width: 220, breakpoint: 'md', collapsed: { mobile: !menuOpen } }}
      padding={{ base: 'md', md: 'xl' }}
      transitionDuration={0}
    >
      <a
        href="#main"
        className={classes.skip}
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
      >
        Skip to content
      </a>
      <AppShell.Header className={classes.header} hiddenFrom="md">
        <Burger opened={menuOpen} onClick={menu.toggle} size="sm" transitionDuration={280} aria-label="Menu" />
        <span className={classes.name}>Billwise</span>
      </AppShell.Header>
      <AppShell.Navbar aria-label="Main menu" className={classes.menu}>
        <Text className={classes.name} visibleFrom="md" px="sm" pb="lg">
          Billwise
        </Text>
        <AppShell.Section grow>
          <MenuLinks pages={menuFor(user.role)} onOpen={menu.close} />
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
      <AppShell.Main ref={main} id="main" tabIndex={-1} className={classes.page}>
        <div key={pathname} className={classes.arriving}>
          {children}
        </div>
      </AppShell.Main>
      {/* A new page opens at its top; Back returns to where one was. */}
      <ScrollRestoration />
    </AppShell>
  );
}
