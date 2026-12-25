import * as React from 'react';
import { CustomStyleProvider, useCustomStyle } from '../Contexts/CustomStyleContext';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import DialogTitle from '@mui/material/DialogTitle';
import Dialog from '@mui/material/Dialog';
import { ListSubheader } from '@mui/material';
import NoResultsFoundPopupComponent from '../Popup/NoResultsFoundPopupComponent';
import { AutoFillCredential } from '../Messaging/Protocol/AutoFillCredential';
import CredentialsListItem from '../Popup/CredentialsListItem';
import { createTheme, ThemeProvider } from '@mui/material/styles';

import { SettingsStore } from '../Settings/SettingsStore';
import CssBaseline from '@mui/material/CssBaseline';



const emails = ['username@gmail.com', 'user02@gmail.com'];



export interface SimpleDialogProps {
  open: boolean;
  groupedCredentials: Map<string, AutoFillCredential[]>;
  selectedValue: string;
  onClose: (value: string) => void;
  fillCredential: (credential: AutoFillCredential) => void;
}

function SimpleDialog(props: SimpleDialogProps) {
  const { onClose, groupedCredentials, selectedValue, open, fillCredential } = props;

  const handleClose = () => {
    onClose(selectedValue);
  };

  async function handleListItemClick(credential: AutoFillCredential): Promise<void> {
    fillCredential(credential);
    onClose('email');
  }
  const { getCustomStyle } = useCustomStyle();
  const [showActions, setShowActions] = React.useState(false);
  React.useEffect(() => {
    SettingsStore.getSettings().then(settings => setShowActions(!settings.hideCredentialDetailsOnPopup));
  }, []);

  return (
    <ThemeProvider theme={createTheme(getCustomStyle())}>
      <CssBaseline />
      <Dialog onClose={handleClose} open={open}>
        <DialogTitle>Select Credential</DialogTitle>

        <List sx={{ minwidth: '400px', maxWidth: '400px', overflow: 'hidden', scrollbarWidth: 'none', mt: 0, pt: 0 }}>
          {groupedCredentials.size == 0 ? (
            <NoResultsFoundPopupComponent />
          ) : (
            <div>
              {[...groupedCredentials.keys()].map(databaseName => (
                <div key={databaseName}>
                  <ListSubheader sx={{ lineHeight: '20px' }}>
                    {databaseName}
                  </ListSubheader>
                  {(groupedCredentials.get(databaseName) || []).map(credential => (
                    <ListItem key={credential.uuid} disableGutters disablePadding sx={{ display: 'block' }}>
                      <CredentialsListItem credential={credential} showActions={showActions} onClick={handleListItemClick} />
                    </ListItem>
                  ))}
                </div>
              ))}
            </div>
          )}
        </List>

      </Dialog>
    </ThemeProvider>
  );
}

export interface SelectCredentialComponentProps {
  groupedCredentials: Map<string, AutoFillCredential[]>;
  fillCredential: (credential: AutoFillCredential) => void;
}

export default function SelectCredentialComponent(props: SelectCredentialComponentProps) {
  const [open, setOpen] = React.useState(true);
  const [selectedValue, setSelectedValue] = React.useState(emails[1]);

  const handleClose = (value: string) => {
    setOpen(false);
    setSelectedValue(value);
  };

  return (
    <CustomStyleProvider>
      <SimpleDialog selectedValue={selectedValue} open={open} onClose={handleClose} groupedCredentials={props.groupedCredentials} fillCredential={props.fillCredential} />
    </CustomStyleProvider>
  );
}
