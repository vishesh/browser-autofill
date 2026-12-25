import React from 'react';
import IconButton from '@mui/material/IconButton';

import { Box, Typography } from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ContentPasteGoIcon from '@mui/icons-material/ContentPasteGo';
import { useTranslation } from 'react-i18next';

interface CustomTextBoxProps {
  title: string;
  value: string;

  allowConceal?: boolean;
  allowCopy?: boolean;
  allowAutofill?: boolean;
  allowRedirect?: boolean;

  onCopy?: (value: string) => void;
  onAutofill?: (value: string, appendValue?: boolean) => void;
  onRedirect?: (value: string) => void;
}

function CustomTextBox({
  title,
  value,
  allowConceal = false,
  allowCopy = false,
  allowAutofill = false,
  allowRedirect = false,
  onCopy,
  onAutofill,
  onRedirect,
}: CustomTextBoxProps) {
  const [hideText, setHideText] = React.useState(allowConceal);
  const [t] = useTranslation('global');
  const fieldId = React.useId();
  const actions = [
    {
      enabled: allowConceal,
      label: t('general.show-hide'),
      icon: hideText ? <Visibility /> : <VisibilityOff />,
      run: () => setHideText((hidden) => !hidden),
    },
    { enabled: allowRedirect, label: t('general.launch-url'), icon: <OpenInNewIcon />, run: () => onRedirect?.(value) },
    { enabled: allowCopy, label: t('general.copy'), icon: <ContentCopyIcon />, run: () => onCopy?.(value) },
    { enabled: allowAutofill, label: t('general.autofill'), icon: <ContentPasteGoIcon />, run: () => onAutofill?.(value) },
  ];

  return (
    <Box sx={{ flex: 1, minWidth: 0, textAlign: 'left', py: '3px' }}>
      <Typography
        component="label"
        htmlFor={fieldId}
        variant="caption"
        color="text.secondary"
        sx={{ display: 'block', lineHeight: 1.25, overflowWrap: 'anywhere' }}
      >
        {title}
      </Typography>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: '1px',
          '& input': {
            flex: 1,
            minWidth: 0,
            p: 0,
            border: 0,
            background: 'transparent',
            color: 'inherit',
            font: 'inherit',
            textOverflow: 'ellipsis',
            cursor: allowAutofill ? 'pointer' : 'text',
          },
          '& button': { width: 24, height: 24, p: 0 },
          '& svg': { fontSize: 15 },
        }}
        typography="body2"
      >
        <input
          id={fieldId}
          size={hideText ? 8 : Math.min(24, Math.max(6, value.length))}
          readOnly
          type={hideText ? 'password' : 'text'}
          value={value}
          onClick={allowAutofill ? () => onAutofill?.(value) : undefined}
        />
        {actions
          .filter((action) => action.enabled)
          .map((action) => (
            <IconButton key={action.label} title={action.label} aria-label={action.label} onClick={action.run}>
              {action.icon}
            </IconButton>
          ))}
      </Box>
    </Box>
  );
}

export default CustomTextBox;
