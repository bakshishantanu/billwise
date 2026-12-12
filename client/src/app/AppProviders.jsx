import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ApiError } from '../shared/api.js';
import { getSession, subscribeToSession } from '../shared/session.js';
import { cssVariablesResolver, theme } from './theme.js';

/**
 * Once more, unless the API has refused: asking again won't change that.
 * @param {number} failures
 * @param {Error} error
 */
const shouldRetry = (failures, error) =>
  failures < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500);

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: shouldRetry, refetchOnWindowFocus: false },
    },
  });

/**
 * Everything every screen needs: theme and server-state cache. The cache is
 * emptied when a session ends, so the next user never sees the last one's data.
 * @param {{ children: import('react').ReactNode }} props
 */
export function AppProviders({ children }) {
  const [queryClient] = useState(createQueryClient);
  useEffect(
    () =>
      subscribeToSession(() => {
        if (getSession().token === null) {
          queryClient.clear();
        }
      }),
    [queryClient],
  );
  return (
    <MantineProvider theme={theme} cssVariablesResolver={cssVariablesResolver} forceColorScheme="light">
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </MantineProvider>
  );
}
