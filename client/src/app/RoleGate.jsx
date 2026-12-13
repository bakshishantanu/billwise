import { useEffect } from 'react';
import { Navigate, useOutletContext } from 'react-router';
import { BackLink } from './BackLink.jsx';
import { startPath } from './pages.js';
import { MessagePage } from './MessagePage.jsx';

/**
 * Shows a page to the roles that may open it. The address `/` is everyone's
 * front door, so it leads a role without the dashboard to its own first page.
 * @param {{ page: import('./pages.js').Page }} props
 */
export function RoleGate({ page }) {
  /** @type {import('../shared/queries.js').User} */
  const { role } = useOutletContext();
  useEffect(() => {
    document.title = `${page.label} – Billwise`;
    return () => {
      document.title = 'Billwise';
    };
  }, [page.label]);
  if (page.roles.includes(role)) {
    return (
      <>
        <BackLink page={page} role={role} />
        <page.Component />
      </>
    );
  }
  if (page.path === '/') {
    return <Navigate to={startPath(role)} replace />;
  }
  return <MessagePage title="You can’t open this page">“{page.label}” isn’t part of your role’s menu.</MessagePage>;
}
