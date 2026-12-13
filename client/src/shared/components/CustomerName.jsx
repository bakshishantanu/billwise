import { Anchor } from '@mantine/core';
import { canManageCustomers } from '../permissions.js';
import { useMe } from '../useSignedIn.js';
import { PageLink } from './PageLink.jsx';

/** A customer's name; a link to the customer for those who may open that page. @param {{ customer: { code: string, name: string } }} props */
export function CustomerName({ customer: { code, name } }) {
  const { data: user } = useMe();
  return canManageCustomers(user?.role) ? (
    <Anchor component={PageLink} to={`/customers/${encodeURIComponent(code)}`} inherit>
      {name}
    </Anchor>
  ) : (
    name
  );
}
