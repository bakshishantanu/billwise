import { FileUp } from 'lucide-react';
import { useState } from 'react';
import classes from './DropZone.module.css';

/**
 * A large place to drop files on. It is the label of a plain file input, so a
 * click or the keyboard opens the browser's own file chooser.
 * @param {{ onFiles: (files: File[]) => void, busy: boolean }} props
 */
export function DropZone({ onFiles, busy }) {
  const [over, setOver] = useState(false);
  return (
    <label
      className={classes.zone}
      data-over={over || undefined}
      data-testid="drop-zone"
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        if (!busy) {
          onFiles([...event.dataTransfer.files]);
        }
      }}
    >
      <input
        type="file"
        accept=".csv"
        multiple
        disabled={busy}
        onChange={(event) => {
          const files = [...event.currentTarget.files];
          // Choosing the same file again should count as a new choice.
          event.currentTarget.value = '';
          onFiles(files);
        }}
      />
      <FileUp size={22} aria-hidden />
      <span>
        <strong>{busy ? 'Uploading…' : 'Drop supplier files here, or choose files'}</strong>
        <small>Up to 10 .csv files of at most 2 MB, named like vega_2026-12-11.csv</small>
      </span>
    </label>
  );
}
