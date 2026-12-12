import { useQuery } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { meQuery } from './queries.js';
import { getSession, subscribeToSession } from './session.js';

/** The current session; renders again when it starts or ends. */
export const useSession = () => useSyncExternalStore(subscribeToSession, getSession);

/** Who is signed in: the answer to `GET /api/auth/me`, asked once per session. */
export function useMe() {
  const { token } = useSession();
  return useQuery({ ...meQuery(), enabled: token !== null });
}
