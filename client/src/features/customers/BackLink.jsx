import { Anchor } from '@mantine/core';
import { ArrowLeft } from 'lucide-react';
import { useLocation } from 'react-router';
import { PageLink } from '../../shared/components/PageLink.jsx';

/** Back to the order whose customer this is, when it was opened from there; else to the list. */
export function BackLink() {
  const { state } = useLocation();
  const back = state?.fromOrder
    ? { to: `/orders/${state.fromOrder}`, label: `Back to ${state.fromOrder}` }
    : { to: '/customers', label: 'Back to customers' };
  return (
    <Anchor component={PageLink} to={back.to} size="sm" display="inline-flex" style={{ alignItems: 'center', gap: '0.375rem' }}>
      <ArrowLeft size={16} aria-hidden />
      {back.label}
    </Anchor>
  );
}
