import { Stack, Title } from '@mantine/core';
import { ImportHistory } from './ImportHistory.jsx';
import { UploadFiles } from './UploadFiles.jsx';

/** The suppliers' shipment files: bring them in, and see what each one did. */
export const ImportsPage = () => (
  <Stack gap="lg">
    <Title order={1}>Imports</Title>
    <UploadFiles />
    <ImportHistory />
  </Stack>
);
