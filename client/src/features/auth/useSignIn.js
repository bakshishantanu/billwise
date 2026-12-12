import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../shared/api.js';
import { meQuery } from '../../shared/queries.js';
import { startSession } from '../../shared/session.js';

/** Signs in with an email and password; the answer also says who it is. */
export function useSignIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: /** @param {{ email: string, password: string }} credentials */ (credentials) =>
      apiFetch('/api/auth/login', { method: 'POST', body: credentials }),
    onSuccess: ({ token, user }) => {
      queryClient.setQueryData(meQuery().queryKey, user);
      startSession(token);
    },
  });
}
