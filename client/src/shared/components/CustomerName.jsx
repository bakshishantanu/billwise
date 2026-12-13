import { Anchor } from '@mantine/core';
import { canManageCustomers } from '../permissions.js';
import { useMe } from '../useSignedIn.js';
import { PageLink } from './PageLink.jsx';

/**
 * A customer's name; a link to the customer for those who may open that page.
 * @param {{ customer: { code: string, name: string }, fromOrder?: string }} props `fromOrder` is the order to lead back to
 */
export function CustomerName({ customer: { code, name }, fromOrder }) {
  const { data: user } = useMe();
  return canManageCustomers(user?.role) ? (
    <Anchor component={PageLink} to={`/customers/${encodeURIComponent(code)}`} state={{ fromOrder }} inherit>
      {name}
    </Anchor>
  ) : (
    name
  );
}
