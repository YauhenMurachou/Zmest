import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import { FC, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch } from 'react-redux';

import { messagesPageSize } from 'src/api/dialogsApi';
import { MessagesDay } from 'src/components/common/molecules/messagesDay/MessagesDay';
import { ThreadMessages, deleteDialogMessage } from 'src/redux/dialogsReducer';
import { AppDispatch } from 'src/redux/redux-store';
import { separateByDate } from 'src/utils/date';

import styles from './MessagesList.module.css';

type Props = {
  messages: ThreadMessages;
  busy: boolean;
  loadPage: (page: number) => void;
};

export const MessagesList: FC<Props> = ({ messages, busy, loadPage }) => {
  const { t } = useTranslation();
  const dispatch = useDispatch<AppDispatch>();
  const scroller = useRef<HTMLDivElement>(null);
  const previous = useRef<{ first: number; last: number; height: number }>();
  const [selected, setSelected] = useState<number>();
  const [deleting, setDeleting] = useState(false);
  const [failed, setFailed] = useState(false);
  const { items, totalCount, loadedThrough } = messages;

  useLayoutEffect(() => {
    const node = scroller.current;
    if (!node || !items.length) {
      previous.current = undefined;
      return;
    }
    const first = items[0].id;
    const last = items[items.length - 1].id;
    const prior = previous.current;
    if (!prior || prior.last !== last) {
      node.scrollTop = node.scrollHeight;
    } else if (prior.first !== first && node.scrollHeight > prior.height) {
      // Keep the first visible message in place when older messages are prepended.
      node.scrollTop += node.scrollHeight - prior.height;
    }
    previous.current = { first, last, height: node.scrollHeight };
  }, [items]);

  const close = () => {
    setFailed(false);
    setSelected(undefined);
  };
  const remove = async () => {
    if (selected === undefined || deleting) {
      return;
    }
    setDeleting(true);
    setFailed(false);
    try {
      await dispatch(deleteDialogMessage(selected));
      close();
    } catch {
      setFailed(true);
    } finally {
      setDeleting(false);
    }
  };

  if (!items.length && !totalCount) {
    return (
      <p className={styles.empty} role="status">
        {t('dialogs.empty')}
      </p>
    );
  }
  return (
    <div className={styles.messages} ref={scroller}>
      {loadedThrough < totalCount && (
        <Button
          className={styles.earlier}
          type="button"
          disabled={busy}
          onClick={() =>
            loadPage(Math.floor(loadedThrough / messagesPageSize) + 1)
          }
        >
          {t('dialogs.earlier')}
        </Button>
      )}
      {Object.entries(separateByDate(items)).map(([day, group]) => (
        <MessagesDay
          key={day}
          messages={group}
          busy={busy}
          onDelete={setSelected}
        />
      ))}
      <Dialog
        open={selected !== undefined}
        onClose={deleting ? undefined : close}
        aria-labelledby="delete-message"
        aria-describedby="delete-explanation"
      >
        <DialogTitle id="delete-message">{t('dialogs.confirm')}</DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-explanation">
            {t('dialogs.deleteBody')}
          </DialogContentText>
          {failed && (
            <p role="alert" className={styles.error}>
              {t('dialogs.deleteFailed')}
            </p>
          )}
        </DialogContent>
        <DialogActions>
          <Button type="button" disabled={deleting} onClick={close}>
            {t('dialogs.cancel')}
          </Button>
          <Button
            type="button"
            disabled={deleting}
            color="error"
            onClick={remove}
          >
            {t('chat.delete')}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};
