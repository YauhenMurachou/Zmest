import { Button, CircularProgress } from '@mui/material';
import { FC, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';

import { profileApi } from 'src/api/profileApi';
import { usersApi } from 'src/api/usersApi';
import MessagesHeader from 'src/components/common/molecules/messagesHeader/MessagesHeader';
import { SendMessageForm } from 'src/components/common/molecules/sendMessageForm/SendMessageForm';
import { MessagesList } from 'src/components/common/organisms/messagesList/MessagesList';
import {
  getDialogsAction,
  getMessagesListAction,
  messagesListCleared,
  sendDialogMessage,
} from 'src/redux/dialogsReducer';
import { AppDispatch, RootState } from 'src/redux/redux-store';
import { Dialog } from 'src/types';

import styles from './DialogOpened.module.css';

type Props = { userId: number; dialog?: Dialog };

const DialogOpened: FC<Props> = ({ userId, dialog }) => {
  const dispatch = useDispatch<AppDispatch>();
  const { t } = useTranslation();
  const { thread, listStatus } = useSelector(
    (state: RootState) => state.dialogs
  );
  const [friend, setFriend] = useState<Pick<Dialog, 'userName' | 'photos'>>();
  const [lookup, setLookup] = useState<'idle' | 'error' | 'unfollowed'>('idle');
  const [sending, setSending] = useState(false);
  const companion = dialog ?? friend;
  const ready = Boolean(companion);
  const current = thread?.userId === userId ? thread : null;
  const loading = !current || current.status === 'loading';

  // A new conversation has no inbox entry until the first message is sent.
  useEffect(() => {
    if (ready || listStatus !== 'ready' || lookup !== 'idle') {
      return;
    }
    let active = true;
    const findFriend = async () => {
      try {
        const followed = await usersApi.isFollowing(userId);
        if (!active) {
          return;
        }
        if (!followed) {
          setLookup('unfollowed');
          return;
        }
        const profile = await profileApi.getProfile(userId);
        if (active) {
          setFriend({ userName: profile.fullName, photos: profile.photos });
        }
      } catch {
        if (active) {
          setLookup('error');
        }
      }
    };
    findFriend();
    return () => {
      active = false;
    };
  }, [ready, listStatus, userId, lookup]);

  useEffect(() => {
    if (!ready) {
      return;
    }
    // Loading a thread marks it read on the server. Defer a background
    // tab's first request until the user actually opens it.
    const open = () => {
      if (!document.hidden) {
        document.removeEventListener('visibilitychange', open);
        dispatch(getMessagesListAction({ userId, page: 1 }));
      }
    };
    document.addEventListener('visibilitychange', open);
    open();
    return () => {
      document.removeEventListener('visibilitychange', open);
      dispatch(messagesListCleared());
    };
  }, [dispatch, userId, ready]);

  useEffect(() => {
    // Don't replace older pages while the user is reading history.
    if (
      !dialog?.newMessages ||
      current?.status !== 'ready' ||
      current.page !== 1 ||
      sending
    ) {
      return;
    }
    const refresh = () => {
      if (!document.hidden && document.hasFocus()) {
        dispatch(getMessagesListAction({ userId, page: 1 }));
      }
    };
    refresh();
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [
    dispatch,
    userId,
    dialog?.newMessages,
    current?.status,
    current?.page,
    sending,
  ]);

  const loadPage = (page: number) =>
    dispatch(getMessagesListAction({ userId, page }));
  const send = async (body: string) => {
    setSending(true);
    try {
      await dispatch(sendDialogMessage(userId, body));
    } finally {
      setSending(false);
    }
  };

  const renderBody = () => {
    if (!ready && lookup === 'unfollowed') {
      return <p className={styles.notice}>{t('users.onlyFriend')}</p>;
    }
    if (!ready && (lookup === 'error' || listStatus === 'error')) {
      return (
        <div className={styles.notice} role="alert">
          <p>{t('dialogs.threadFailed')}</p>
          <Button
            type="button"
            onClick={() => {
              setLookup('idle');
              dispatch(getDialogsAction());
            }}
          >
            {t('chat.retry')}
          </Button>
        </div>
      );
    }
    if (!current?.messages && loading) {
      return (
        <CircularProgress
          className={styles.notice}
          size={28}
          aria-label={t('dialogs.loading') ?? ''}
        />
      );
    }
    return (
      <>
        {current?.status === 'error' && (
          <div className={styles.error} role="alert">
            {t('dialogs.threadFailed')}
            <Button type="button" onClick={() => loadPage(current.page)}>
              {t('chat.retry')}
            </Button>
          </div>
        )}
        {current?.messages && (
          <>
            <MessagesList
              messages={current.messages}
              busy={loading || sending}
              loadPage={loadPage}
            />
            <SendMessageForm disabled={loading} onSend={send} />
          </>
        )}
      </>
    );
  };

  return (
    <section className={styles.thread}>
      <MessagesHeader
        userId={userId}
        companion={companion}
        onRefresh={() => loadPage(1)}
        busy={loading || sending}
      />
      {renderBody()}
    </section>
  );
};

export default DialogOpened;
