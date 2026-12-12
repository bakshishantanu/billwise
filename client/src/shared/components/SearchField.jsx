import { TextInput } from '@mantine/core';
import { useDebouncedCallback } from '@mantine/hooks';
import { Search } from 'lucide-react';
import { useState } from 'react';

const PAUSE_MS = 300;

/**
 * A search box that reports after a short pause in typing, and follows the
 * value from outside (Back, or "show all").
 * @param {{ label: string, value: string, onChange: (text: string) => void }} props
 */
export function SearchField({ label, value, onChange }) {
  const [text, setText] = useState(value);
  const [lastValue, setLastValue] = useState(value);
  const report = useDebouncedCallback((/** @type {string} */ next) => onChange(next.trim()), PAUSE_MS);

  if (value !== lastValue) {
    setLastValue(value);
    if (value !== text.trim()) {
      setText(value);
    }
  }

  return (
    <TextInput
      type="search"
      aria-label={label}
      placeholder={label.replace(/^Search /, '').replace(/^./, (letter) => letter.toUpperCase())}
      leftSection={<Search size={16} aria-hidden />}
      maxLength={100}
      w="16.5rem"
      value={text}
      onChange={(event) => {
        setText(event.currentTarget.value);
        report(event.currentTarget.value);
      }}
    />
  );
}
