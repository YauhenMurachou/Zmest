import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { TextField } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import styles from './ProfileStatus.module.css';

type Props = {
  status: string;
  updateStatus?: (status: string) => void;
  isOwner: boolean;
};

const ProfileStatus = ({ status, updateStatus, isOwner }: Props) => {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<string | null>(null);

  if (!isOwner) {
    return status ? <p className={styles.status}>{status}</p> : null;
  }

  if (draft === null) {
    return (
      <button
        type="button"
        className={styles.status}
        onClick={() => setDraft(status)}
        aria-label={t('status.click') ?? ''}
      >
        {status || t('status.add')}
        <EditOutlinedIcon fontSize="inherit" />
      </button>
    );
  }

  const save = () => {
    if (draft.trim() !== status) {
      updateStatus?.(draft.trim());
    }
    setDraft(null);
  };

  return (
    <TextField
      autoFocus
      variant="standard"
      value={draft}
      inputProps={{ 'aria-label': t('status.status') ?? '' }}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={save}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          save();
        } else if (event.key === 'Escape') {
          setDraft(null);
        }
      }}
    />
  );
};

export default ProfileStatus;
