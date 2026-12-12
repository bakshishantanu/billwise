import { Navigate, useLocation } from 'react-router';
import { LoginPage } from '../features/auth/LoginPage.jsx';
import { useMe, useSession } from '../shared/useSignedIn.js';
import { canOpen, startPath } from './pages.js';

/**
 * The sign-in page, until someone is signed in: then back to the page they came
 * from, or to the first page of their menu.
 */
export function SignInRoute() {
  const { expired } = useSession();
  const { data: user } = useMe();
  const { state } = useLocation();
  if (user) {
    const from = state?.from;
    return <Navigate to={from && canOpen(user.role, from.pathname) ? from : startPath(user.role)} replace />;
  }
  return <LoginPage expired={expired} />;
}
