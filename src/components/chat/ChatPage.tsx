import { Alert, Button, LinearProgress } from '@mui/material';
import { FC, memo } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { Redirect } from 'react-router-dom';

import { Messages } from 'src/components/chat/messages/Messages';
import { SendMessageForm } from 'src/components/common/molecules/sendMessageForm/SendMessageForm';
import {
  sendMessageThunkCreator,
  startMessagesThunkCreator,
} from 'src/redux/chatReducer';
import store, { RootState } from 'src/redux/redux-store';

import classes from './ChatPage.module.css';

export const ChatPage: FC = memo(() => {
  const { t } = useTranslation();
  const dispatch = useDispatch<typeof store.dispatch>();
  const isAuth = useSelector((state: RootState) => state.auth.isAuth);
  const status = useSelector((state: RootState) => state.chat.status);
  const empty = useSelector((state: RootState) => !state.chat.messages.length);

  if (!isAuth) {
    return <Redirect to="/Login" />;
  }

  return (
    <section className={classes.chat}>
      <h1 className={classes.title}>{t('chat.title')}</h1>
      {status === 'pending' && (
        <LinearProgress aria-label={t('chat.connecting') ?? undefined} />
      )}
      {status === 'error' && (
        <Alert
          severity="error"
          action={
            <Button
              type="button"
              color="inherit"
              onClick={() => dispatch(startMessagesThunkCreator())}
            >
              {t('chat.retry')}
            </Button>
          }
        >
          {t('chat.unavailable')}
        </Alert>
      )}
      {empty ? (
        <div className={classes.empty} role="status">
          {status === 'ready' && t('chat.empty')}
          {status === 'pending' && t('chat.connecting')}
        </div>
      ) : (
        <Messages />
      )}
      <SendMessageForm
        status={status}
        sendMessageChat={(message) =>
          dispatch(sendMessageThunkCreator(message))
        }
      />
    </section>
  );
});
