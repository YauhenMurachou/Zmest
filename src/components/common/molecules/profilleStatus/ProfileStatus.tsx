import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { TextField } from '@mui/material';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import styles from './ProfileStatus.module.css';

type Props = {
  status: string;
  updateStatus?: (status: string) => Promise<void>;
  isOwner: boolean;
};

const ProfileStatus = ({ status, updateStatus, isOwner }: Props) => {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const inFlight = useRef(false);

  if (!isOwner || !updateStatus) {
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

  const save = async () => {
    if (inFlight.current) {
      return;
    }
    const value = draft.trim();
    if (value === status) {
      setDraft(null);
      return;
    }
    inFlight.current = true;
    setSaving(true);
    setFailed(false);
    try {
      await updateStatus(value);
      setDraft(null);
    } catch {
      setFailed(true);
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  };

  return (
    <TextField
      autoFocus
      variant="standard"
      value={draft}
      error={failed}
      helperText={failed && t('settings.saveFailed')}
      inputProps={{
        'aria-label': t('status.status') ?? '',
        maxLength: 300,
        readOnly: saving,
      }}
      onChange={(event) => {
        setDraft(event.target.value);
        setFailed(false);
      }}
      onBlur={save}
      onKeyDown={(event) => {
        if (saving || event.nativeEvent.isComposing) {
          return;
        }
        if (event.key === 'Enter') {
          void save();
        } else if (event.key === 'Escape') {
          setFailed(false);
          setDraft(null);
        }
      }}
    />
  );
};

export default ProfileStatus;
