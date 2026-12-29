import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ForumRoundedIcon from '@mui/icons-material/ForumRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import {
  Alert,
  Button,
  IconButton,
  LinearProgress,
  useMediaQuery,
} from '@mui/material';
import { FC, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { Redirect } from 'react-router-dom';

import SearchField from 'src/components/common/atoms/searchField/SearchField';
import { SendMessageForm } from 'src/components/common/molecules/sendMessageForm/SendMessageForm';
import {
  sendMessageThunkCreator,
  startMessagesThunkCreator,
} from 'src/redux/chatReducer';
import { AppDispatch, RootState } from 'src/redux/redux-store';

import styles from './ChatPage.module.css';

import Speakers from './Speakers';
import { Messages } from './messages/Messages';

export const ChatPage: FC = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch<AppDispatch>();
  const { isAuth, userId } = useSelector((state: RootState) => state.auth);
  const { status, messages } = useSelector((state: RootState) => state.chat);
  const collapseSpeakers = useMediaQuery('(max-width: 1120px)');
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const compact = useMediaQuery('(max-width: 700px)');
  const toggle = useRef<HTMLButtonElement>(null);

  if (!isAuth || userId === null) {
    return <Redirect to="/Login" />;
  }

  const query = search.trim().toLowerCase();
  const closeSearch = () => {
    setSearch('');
    setSearchOpen(false);
  };
  const filter = (
    <SearchField
      label={t('chat.search')}
      search={search}
      onSearch={setSearch}
      autoFocus={compact}
      onEscape={() => {
        closeSearch();
        toggle.current?.focus();
      }}
    />
  );
  const hasMessages = messages.length > 0;
  const speakers = hasMessages && (
    <Speakers messages={messages} ownId={userId} compact={collapseSpeakers} />
  );
  const showSearch = compact && (searchOpen || !!search);

  return (
    <main
      className={styles.page}
      data-empty={!hasMessages}
      aria-labelledby="room-title"
    >
      <section className={styles.room}>
        <header className={styles.header}>
          <div className={styles.mark}>
            <ForumRoundedIcon />
          </div>
          <div className={styles.heading}>
            <h1 id="room-title">{t('chat.title')}</h1>
            <p data-status={status}>
              <span>{t('chat.' + status)}</span>
              <span className={styles.visibility}>{t('chat.visibility')}</span>
            </p>
          </div>
          {hasMessages &&
            (compact ? (
              <IconButton
                type="button"
                ref={toggle}
                aria-label={
                  t(showSearch ? 'dialogs.close' : 'chat.search') ?? ''
                }
                aria-expanded={showSearch}
                onClick={() =>
                  showSearch ? closeSearch() : setSearchOpen(true)
                }
              >
                {showSearch ? <CloseRoundedIcon /> : <SearchRoundedIcon />}
              </IconButton>
            ) : (
              <div className={styles.search}>{filter}</div>
            ))}
          {collapseSpeakers && speakers}
        </header>
        {showSearch && <div className={styles.search}>{filter}</div>}
        {status === 'pending' && (
          <LinearProgress aria-label={t('chat.connecting') ?? undefined} />
        )}
        {status === 'error' && (
          <Alert
            className={styles.alert}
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
        {hasMessages ? (
          <Messages messages={messages} query={query} ownId={userId} />
        ) : (
          <div className={styles.empty} role="status">
            {status === 'ready' && (
              <>
                <ForumRoundedIcon />
                <h2>{t('chat.empty')}</h2>
                <p>{t('chat.start')}</p>
              </>
            )}
            {status === 'pending' && t('chat.connecting')}
          </div>
        )}
        <SendMessageForm
          status={status}
          onSend={async (message) => {
            await dispatch(sendMessageThunkCreator(message));
            closeSearch();
          }}
        />
      </section>
      {!collapseSpeakers && speakers}
    </main>
  );
};
