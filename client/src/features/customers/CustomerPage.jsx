import { Skeleton, Stack, Text, Title, VisuallyHidden } from '@mantine/core';
import { useParams } from 'react-router';
import { Fact, Facts } from '../../shared/components/Facts.jsx';
import { RecordPage } from '../../shared/components/RecordPage.jsx';
import { customerQuery } from '../../shared/queries.js';
import { BackLink } from './BackLink.jsx';
import { PolicyForm } from './PolicyForm.jsx';

/** One customer: who receives the invoices, and the billing policy, which can be changed here. */
export function CustomerPage() {
  const { code } = useParams();
  return (
    <RecordPage query={customerQuery(code)} skeleton={<CustomerSkeleton />} back={{ to: '/customers', label: 'See all customers' }}>
      {(customer) => <Customer key={customer.code} customer={customer} />}
    </RecordPage>
  );
}

/** @param {{ customer: import('../../shared/queries.js').Customer }} props */
const Customer = ({ customer: { code, name, billingContact, billingNotes, policy } }) => (
  <Stack gap="lg" maw="40rem">
    <Stack gap="xs" align="flex-start">
      <BackLink />
      <Title order={1}>{name}</Title>
    </Stack>
    <Facts>
      <Fact label="Billing contact" second={billingContact?.email}>
        {billingContact?.name ?? 'None on file'}
      </Fact>
    </Facts>
    <section>
      <Title order={2} mb="xs">
        Billing notes
      </Title>
      <Text size="sm" style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
        {billingNotes || 'No notes.'}
      </Text>
    </section>
    <section>
      <Title order={2} mb="xs">
        Billing policy
      </Title>
      <PolicyForm code={code} policy={policy} />
    </section>
  </Stack>
);

const CustomerSkeleton = () => (
  <Stack gap="lg" maw="40rem">
    <VisuallyHidden role="status">Loading the customer</VisuallyHidden>
    <Stack gap="xs" align="flex-start">
      <BackLink />
      <Skeleton width="20rem" height="2rem" />
    </Stack>
    <Skeleton width="14rem" height="3.5rem" />
    <Skeleton height="3.5rem" />
    <Skeleton height="11rem" />
  </Stack>
);
