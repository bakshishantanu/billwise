import { Alert, Stack } from '@mantine/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CircleAlert } from 'lucide-react';
import { useState } from 'react';
import { apiFetch } from '../../shared/api.js';
import { refreshImports } from '../../shared/queries.js';
import { DropZone } from './DropZone.jsx';
import { problemWithFiles } from './problemWithFiles.js';
import { UploadCard } from './UploadCard.jsx';

/** @typedef {{ fileId: string, fileName: string, status: 'queued' | 'already_imported' }} Upload */

/** @param {File[]} files @returns {Promise<Upload[]>} */
function sendFiles(files) {
  const form = new FormData();
  for (const file of files) {
    form.append('files', file);
  }
  return apiFetch('/api/imports', { method: 'POST', form });
}

/** Takes the files and follows each one until it is imported or rejected. */
export function UploadFiles() {
  const queryClient = useQueryClient();
  const upload = useMutation({ mutationFn: sendFiles, onSuccess: () => void refreshImports(queryClient) });
  const [refused, setRefused] = useState(/** @type {string | null} */ (null));
  const problem = refused ?? upload.error?.message;

  /** @param {File[]} files */
  function take(files) {
    const reason = problemWithFiles(files);
    setRefused(reason);
    if (reason === null && files.length > 0) {
      upload.mutate(files);
    }
  }

  return (
    <Stack>
      <DropZone onFiles={take} busy={upload.isPending} />
      {problem && <Alert color="red" icon={<CircleAlert aria-hidden />} title={problem} />}
      {upload.data && (
        <Stack component="ul" gap="sm" m={0} p={0} aria-label="Files just uploaded">
          {upload.data.map((file, place) => (
            // Two copies of a file in one upload share their id.
            <UploadCard key={`${place} ${file.fileId}`} upload={file} />
          ))}
        </Stack>
      )}
    </Stack>
  );
}
