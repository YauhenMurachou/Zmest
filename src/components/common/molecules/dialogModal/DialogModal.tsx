import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { Dialog, DialogTitle, IconButton } from '@mui/material';
import { FC, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';

import ProfileAvatar from 'src/components/common/atoms/profileAvatar/ProfileAvatar';
import { SendMessageForm } from 'src/components/common/molecules/sendMessageForm/SendMessageForm';
import { sendDialogMessage } from 'src/redux/dialogsReducer';
import { AppDispatch } from 'src/redux/redux-store';
import { UserType } from 'src/types';

import styles from './DialogModal.module.css';

type Props = {
  handleClose: () => void;
  companion: UserType;
  onSent: () => void;
};

const DialogModal: FC<Props> = ({ handleClose, companion, onSent }) => {
  const dispatch = useDispatch<AppDispatch>();
  const { t } = useTranslation();
  const [sending, setSending] = useState(false);

  const { name, id, photos } = companion;
  const send = async (body: string) => {
    setSending(true);
    try {
      await dispatch(sendDialogMessage(id, body));
      onSent();
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog
      open
      fullWidth
      maxWidth="sm"
      PaperProps={{ className: styles.modal }}
      onClose={sending ? undefined : handleClose}
      aria-labelledby="message-title"
    >
      <DialogTitle className={styles.title} id="message-title">
        {t('dialogModal.newMessage')}
        <IconButton
          type="button"
          disabled={sending}
          aria-label={t('dialogs.close') ?? ''}
          onClick={handleClose}
        >
          <CloseRoundedIcon />
        </IconButton>
      </DialogTitle>
      <div className={styles.recipient}>
        <Link to={`/Profile/${id}`}>
          <ProfileAvatar
            className={styles.avatar}
            name={name}
            photo={photos?.small}
          />
          {name}
        </Link>
        <Link to={`/Dialogs/${id}`}>
          {t('dialogModal.redirect')} {name}
        </Link>
      </div>
      <SendMessageForm onSend={send} />
    </Dialog>
  );
};

export default DialogModal;
