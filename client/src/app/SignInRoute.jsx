import { Navigate, useLocation } from 'react-router';
import { LoginPage } from '../features/auth/LoginPage.jsx';
import { useMe, useSession } from '../shared/useSignedIn.js';
import { canOpen, startPath } from './pages.js';

/**
 * The sign-in page, until someone is signed in: then to the page they asked for
 * or were on when their session ended, or else to the first page of their menu.
 */
export function SignInRoute() {
  const { ended } = useSession();
  const { data: user } = useMe();
  const { state } = useLocation();
  if (user) {
    const from = state?.from;
    return <Navigate to={from && canOpen(user.role, from.pathname) ? from : startPath(user.role)} replace />;
  }
  return <LoginPage expired={ended === 'expired'} />;
}
