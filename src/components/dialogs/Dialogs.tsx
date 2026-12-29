import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { Button, CircularProgress } from '@mui/material';
import { FC, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { Redirect, useParams } from 'react-router-dom';

import plane from 'src/images/dialogs-plane.webp';
import { getDialogsAction } from 'src/redux/dialogsReducer';
import { RootState } from 'src/redux/redux-store';

import styles from './Dialogs.module.css';

import NewDialog from './NewDialog';
import DialogOpened from './dialogOpened/DialogOpened';
import DialogTitle from './dialogTitle/DialogTitle';
import DialogsHeader from './dialogsHeader/DialogsHeader';

const Dialogs: FC = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { id } = useParams<{ id?: string }>();
  const userId = Number(id);
  const ownId = useSelector((state: RootState) => state.auth.userId);
  const { dialogs, listStatus, unlistedUnread } = useSelector(
    (state: RootState) => state.dialogs
  );
  const [search, setSearch] = useState('');
  const [unread, setUnread] = useState(false);
  const [composing, setComposing] = useState(false);

  const firstLoad = useRef(true);
  const missingSender = unlistedUnread > 0 && listStatus === 'ready';
  useEffect(() => {
    // Counts for a first-time sender have no inbox row to update yet.
    if (firstLoad.current || missingSender) {
      firstLoad.current = false;
      dispatch(getDialogsAction());
    }
  }, [dispatch, missingSender]);

  if (
    id &&
    (!/^\d+$/.test(id) ||
      !Number.isSafeInteger(userId) ||
      userId < 1 ||
      userId === ownId)
  ) {
    return <Redirect to="/Dialogs" />;
  }

  const query = search.trim().toLowerCase();
  const filtered = dialogs.filter(
    (dialog) =>
      (!unread || dialog.newMessages > 0) &&
      (dialog.userName.toLowerCase().includes(query) ||
        dialog.lastMessage?.toLowerCase().includes(query))
  );
  const current = dialogs.find((item) => item.userId === userId);
  const loading = listStatus === 'loading' || listStatus === 'idle';
  const compose = () => setComposing(true);
  const reload = () => dispatch(getDialogsAction());

  const renderList = () => {
    if (loading && !dialogs.length) {
      return (
        <CircularProgress
          size={26}
          className={styles.loader}
          aria-label={t('dialogs.loading') ?? ''}
        />
      );
    }
    if (!filtered.length && listStatus !== 'error') {
      let text = 'dialogs.noDialogs';
      if (query) {
        text = 'dialogs.noResults';
      } else if (unread) {
        text = 'dialogs.noUnread';
      }
      return (
        <div className={styles.notice} role="status">
          <p>{t(text)}</p>
          {!query && !unread && (
            <Button type="button" onClick={compose}>
              {t('dialogModal.newMessage')}
            </Button>
          )}
        </div>
      );
    }
    return (
      <ul className={styles.rows}>
        {filtered.map((dialog) => (
          <DialogTitle key={dialog.userId} dialog={dialog} />
        ))}
      </ul>
    );
  };

  return (
    <main className={styles.page} data-open={Boolean(id)}>
      <section className={styles.inbox} aria-labelledby="dialogs-title">
        <DialogsHeader
          search={search}
          onSearch={setSearch}
          unread={unread}
          onFilter={setUnread}
          onCompose={compose}
          onRefresh={reload}
          loading={loading}
        />
        {listStatus === 'error' && (
          <div className={styles.notice} role="alert">
            <p>{t('dialogs.listFailed')}</p>
            <Button type="button" onClick={reload}>
              {t('chat.retry')}
            </Button>
          </div>
        )}
        {renderList()}
      </section>
      {id ? (
        <DialogOpened key={userId} userId={userId} dialog={current} />
      ) : (
        <section className={styles.welcome}>
          <img src={plane} alt="" />
          <h2>{t('dialogs.welcome')}</h2>
          <p>{t('dialogs.choose')}</p>
          <Button
            type="button"
            variant="contained"
            disableElevation
            startIcon={<EditOutlinedIcon />}
            onClick={compose}
          >
            {t('dialogModal.newMessage')}
          </Button>
        </section>
      )}
      {composing && (
        <NewDialog
          onClose={() => setComposing(false)}
          onSelect={() => {
            setSearch('');
            setUnread(false);
            setComposing(false);
          }}
        />
      )}
    </main>
  );
};

export default Dialogs;
