import React from 'react';
import { NativeSelect } from '@mui/material';

interface Option {
  title: string;
  value: number;
}

interface PreferenceSelectProps {
  onOptionChange: (value: number) => Promise<void>;
  label: string;
  options: Option[];
  defaultValue: number;
}

export default function PreferenceSelect({ label, options, defaultValue, onOptionChange }: PreferenceSelectProps) {
  return (
    <NativeSelect value={defaultValue} inputProps={{ 'aria-label': label }}
      onChange={event => onOptionChange(Number(event.target.value))}>
      {options.map(option => <option key={option.value} value={option.value}>{option.title}</option>)}
    </NativeSelect>
  );
}
