import { Center, Loader } from '@mantine/core';
import { Navigate, Outlet, useLocation } from 'react-router';
import { LoadError } from '../shared/components/LoadError.jsx';
import { useMe, useSession } from '../shared/useSignedIn.js';
import { AppFrame } from './AppFrame.jsx';

/** Every page but sign-in sits in here: no session, no page. */
export function SignedIn() {
  const { token, ended } = useSession();
  const me = useMe();
  const location = useLocation();
  if (token === null) {
    // Who signs out is done here: the next user, perhaps another one, starts afresh.
    return <Navigate to="/login" state={ended === 'signed out' ? null : { from: location }} replace />;
  }
  if (me.data) {
    return (
      <AppFrame user={me.data}>
        <Outlet context={me.data} />
      </AppFrame>
    );
  }
  return (
    <Center mih="100dvh">
      {me.error ? <LoadError error={me.error} onRetry={me.refetch} /> : <Loader aria-label="Opening Billwise" />}
    </Center>
  );
}
