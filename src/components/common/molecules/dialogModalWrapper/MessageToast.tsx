import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { IconButton, Snackbar, useMediaQuery } from '@mui/material';
import { FC } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { UserType } from 'src/types';

import styles from './MessageToast.module.css';

type Props = { recipient: UserType; onClose: () => void };

const MessageToast: FC<Props> = ({ recipient, onClose }) => {
  const { t } = useTranslation();
  const compact = useMediaQuery('(max-width: 600px)');
  return (
    <Snackbar
      open
      autoHideDuration={6000}
      anchorOrigin={{
        vertical: compact ? 'top' : 'bottom',
        horizontal: 'center',
      }}
      onClose={(_, reason) => {
        if (reason !== 'clickaway') {
          onClose();
        }
      }}
    >
      <div className={styles.toast}>
        <span className={styles.check}>
          <CheckRoundedIcon />
        </span>
        <div className={styles.text}>
          <div role="status">
            <Trans
              i18nKey="messageToast.sent"
              values={{ name: recipient.name }}
              components={{
                person: (
                  <Link
                    to={`/Profile/${recipient.id}`}
                    title={recipient.name}
                    onClick={onClose}
                  />
                ),
              }}
            />
          </div>
          <Link
            className={styles.open}
            to={`/Dialogs/${recipient.id}`}
            onClick={onClose}
          >
            {t('messageToast.open')}
            <ArrowForwardRoundedIcon />
          </Link>
        </div>
        <IconButton
          type="button"
          aria-label={t('dialogs.close') ?? ''}
          onClick={onClose}
          size="small"
        >
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </div>
    </Snackbar>
  );
};

export default MessageToast;
