import { Box, Group, Paper, Skeleton, Stack, Text } from '@mantine/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId } from 'react';
import { LoadError } from '../../shared/components/LoadError.jsx';
import { StatusBadge } from '../../shared/components/StatusBadge.jsx';
import motion from '../../shared/motion.module.css';
import { importQuery, isUnfinished, refreshBilling } from '../../shared/queries.js';
import { ImportCounts, ImportFindings } from './ImportReport.jsx';

/** A file that was just uploaded. @param {{ upload: import('./UploadFiles.jsx').Upload }} props */
export function UploadCard({ upload: { fileId, fileName, status } }) {
  const nameId = useId();
  return (
    <li aria-labelledby={nameId} className={motion.unfolds}>
      <Paper>
        <Box p="md">
          <Text id={nameId} fw={600} style={{ overflowWrap: 'anywhere' }}>
            {fileName}
          </Text>
          {status === 'already_imported' ? (
            <Text size="sm">This file was already imported, so nothing changed.</Text>
          ) : (
            <FollowedImport fileId={fileId} />
          )}
        </Box>
      </Paper>
    </li>
  );
}

/** @param {{ fileId: string }} props */
function FollowedImport({ fileId }) {
  const queryClient = useQueryClient();
  const { data: job, error, refetch } = useQuery(importQuery(fileId));
  const finished = job !== undefined && !isUnfinished(job);

  // What was shipped changes what can be billed.
  useEffect(() => {
    if (finished) {
      void refreshBilling(queryClient);
    }
  }, [finished, queryClient]);

  if (error) {
    return <LoadError error={error} onRetry={refetch} />;
  }
  return (
    <>
      <Group role="status" fz="sm" mb="sm">
        <StatusBadge code={job?.status ?? 'queued'} />
      </Group>
      {finished ? (
        <Stack gap="sm" className={motion.arrives}>
          <ImportCounts report={job.report} />
          <ImportFindings job={job} />
        </Stack>
      ) : (
        // As high as a report with nothing to look at, so the list below stays where it is.
        <Skeleton height="4.5rem" />
      )}
    </>
  );
}
