import { Anchor } from '@mantine/core';
import { ArrowLeft } from 'lucide-react';
import { matchPath, useLocation } from 'react-router';
import { PageLink } from '../shared/components/PageLink.jsx';
import { menuPageOf, PAGES, startPath } from './pages.js';

/** What to call the page at this address: an order or invoice by its number, the rest as in the menu. @param {string} pathname */
function nameOf(pathname) {
  const page = PAGES.find(({ path }) => matchPath(path, pathname));
  const [handle] = Object.values(matchPath(page.path, pathname).params);
  return handle ?? page.label.toLowerCase();
}

/**
 * Above a page that was opened from another one: back to there, with the same
 * tab, filters and page of the list.
 * A page that isn't in the menu always has a way back; opened by its address,
 * it leads to the list it belongs to, or else to the user's first page.
 * @param {{ page: import('./pages.js').Page, role: import('./pages.js').Role }} props
 */
export function BackLink({ page, role }) {
  const { pathname, state } = useLocation();
  if (!state?.from && page.icon) {
    return null;
  }
  const to = state?.from ?? { pathname: menuPageOf(role, pathname)?.path ?? startPath(role) };
  return (
    // The state goes along, so that page still knows its own way back.
    <Anchor component={PageLink} to={to} state={to.state} size="sm" display="flex" w="fit-content" mb="xs" style={{ alignItems: 'center', gap: '0.375rem' }}>
      <ArrowLeft size={16} aria-hidden />
      Back to {nameOf(to.pathname)}
    </Anchor>
  );
}
