import { useQuery } from '@tanstack/react-query';
import { LoadError } from './LoadError.jsx';
import { Nothing } from './Nothing.jsx';

/**
 * A page about one thing with a number, in each of its states: loading, failed,
 * not found (in the server's words) or there.
 * @template Data
 * @param {{
 *   query: import('@tanstack/react-query').UseQueryOptions<Data, any, any, any>,
 *   skeleton: import('react').ReactNode,
 *   children: (data: Data) => import('react').ReactNode,
 * }} props
 */
export function RecordPage({ query, skeleton, children }) {
  const { data, error, refetch } = useQuery(query);
  if (data) {
    return children(data);
  }
  if (error?.status === 404) {
    return <Nothing title={error.message} order={1} />;
  }
  return error ? <LoadError error={error} onRetry={refetch} /> : skeleton;
}
