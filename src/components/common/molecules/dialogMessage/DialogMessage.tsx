import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import DoneAllRoundedIcon from '@mui/icons-material/DoneAllRounded';
import DoneRoundedIcon from '@mui/icons-material/DoneRounded';
import { IconButton } from '@mui/material';
import { FC, memo } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';

import { RootState } from 'src/redux/redux-store';
import { MessageType } from 'src/types';
import { convertDateInTime } from 'src/utils/date';

import styles from './DialogMessage.module.css';

type Props = {
  message: MessageType;
  onDelete: (id: number) => void;
  busy: boolean;
};

export const DialogMessage: FC<Props> = memo(({ message, onDelete, busy }) => {
  const { t } = useTranslation();
  const { addedAt, body, id, senderId, viewed } = message;
  const mine = useSelector(
    (state: RootState) => state.auth.userId === senderId
  );
  const Receipt = viewed ? DoneAllRoundedIcon : DoneRoundedIcon;
  return (
    <li className={styles.row} data-mine={mine}>
      <div className={styles.bubble}>
        <p dir="auto">{body}</p>
        <time dateTime={addedAt}>
          {convertDateInTime(addedAt).slice(0, 5)}
          {mine && (
            <Receipt
              titleAccess={t(viewed ? 'dialogs.read' : 'dialogs.sent') ?? ''}
            />
          )}
        </time>
      </div>
      <IconButton
        type="button"
        size="small"
        disabled={busy}
        aria-label={t('chat.delete') ?? ''}
        title={t('chat.delete') ?? ''}
        onClick={() => onDelete(id)}
      >
        <DeleteOutlineRoundedIcon fontSize="small" />
      </IconButton>
    </li>
  );
});
