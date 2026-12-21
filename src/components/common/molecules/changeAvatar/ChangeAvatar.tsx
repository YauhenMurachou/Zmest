import DeleteIcon from '@mui/icons-material/Delete';
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';
import UploadIcon from '@mui/icons-material/Upload';
import { Alert, Button, Popover } from '@mui/material';
import { ChangeEvent, FC, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { SaveProfilePhoto } from 'src/types';

import classes from './ChangeAvatar.module.css';

type Props = {
  sendPhoto: SaveProfilePhoto;
  isAvatar: boolean;
};

const ChangeAvatar: FC<Props> = ({ sendPhoto, isAvatar }) => {
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { t } = useTranslation();

  const save = async (file: File | null) => {
    setAnchorEl(null);
    setError(null);
    if (file && file.size > 5 * 1024 * 1024) {
      setError('avatar.tooLarge');
      return;
    }

    setSaving(true);
    try {
      await sendPhoto(file);
    } catch {
      setError(file ? 'avatar.uploadFailed' : 'avatar.deleteFailed');
    } finally {
      setSaving(false);
    }
  };

  const loadAvatar = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (file) {
      void save(file);
    }
  };

  return (
    <div className={classes.changeAvatar}>
      <Button
        variant="outlined"
        type="button"
        startIcon={<PhotoCameraOutlinedIcon />}
        disabled={saving}
        onClick={(event) => setAnchorEl(event.currentTarget)}
      >
        {t(saving ? 'avatar.saving' : 'avatar.change')}
      </Button>
      {error && <Alert severity="error">{t(error)}</Alert>}
      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'left',
        }}
      >
        <div className={classes.popoverWrapper}>
          <Button
            variant="contained"
            component="label"
            startIcon={<UploadIcon />}
          >
            {t('avatar.new')}
            <input
              hidden
              accept="image/jpeg,image/png,image/webp"
              type="file"
              onChange={loadAvatar}
            />
          </Button>
          <Button
            variant="contained"
            type="button"
            startIcon={<DeleteIcon />}
            onClick={() => save(null)}
            disabled={!isAvatar}
          >
            {t('avatar.delete')}
          </Button>
        </div>
      </Popover>
    </div>
  );
};

export default ChangeAvatar;
