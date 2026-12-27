import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import {
  Button,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
} from '@mui/material';
import { FC, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { UsersResponse } from 'src/api/api';
import { usersApi } from 'src/api/usersApi';
import SearchField from 'src/components/common/atoms/searchField/SearchField';
import UsersPagination from 'src/components/common/atoms/usersPagination/UsersPagination';
import { calculatePagesCount } from 'src/utils/users';

import styles from './NewDialog.module.css';

import DialogRow from './dialogTitle/DialogTitle';

type Props = {
  onClose: () => void;
  onSelect: () => void;
};

const pageSize = 10;

const NewDialog: FC<Props> = ({ onClose, onSelect }) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState({ search: '', page: 1 });
  const [friends, setFriends] = useState<UsersResponse>();
  const [failed, setFailed] = useState(false);
  const { page, search } = query;

  const load = (nextPage: number, term: string) => {
    setFailed(false);
    setFriends(undefined);
    setQuery({ page: nextPage, search: term });
  };

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(
      async () => {
        try {
          const result = await usersApi.getFriends(
            query.page,
            pageSize,
            query.search.trim()
          );
          if (result.error) {
            throw new Error(result.error);
          }
          if (active) {
            setFriends(result);
          }
        } catch {
          if (active) {
            setFailed(true);
          }
        }
      },
      query.search ? 250 : 0
    );

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  const renderFriends = () => {
    if (failed) {
      return (
        <div className={styles.notice} role="alert">
          <p>{t('dialogs.friendsFailed')}</p>
          <Button type="button" onClick={() => load(page, search)}>
            {t('chat.retry')}
          </Button>
        </div>
      );
    }
    if (!friends) {
      return (
        <div className={styles.notice}>
          <CircularProgress size={24} aria-label={t('dialogs.loading') ?? ''} />
        </div>
      );
    }
    if (!friends.items.length) {
      return (
        <div className={styles.notice} role="status">
          {search ? (
            t('dialogs.noResults')
          ) : (
            <>
              <p>{t('dialogs.noFriends')}</p>
              <Button component={Link} to="/Users">
                {t('dialogs.findFriends')}
              </Button>
            </>
          )}
        </div>
      );
    }
    return (
      <>
        <ul className={styles.friends}>
          {friends.items.map(({ id, name, photos, status }) => (
            <DialogRow
              key={id}
              dialog={{
                userId: id,
                userName: name,
                photos,
                lastMessage: status,
                newMessages: 0,
              }}
              onSelect={onSelect}
            />
          ))}
        </ul>
        <UsersPagination
          pagesCount={calculatePagesCount(friends.totalCount, pageSize)}
          currentPage={page}
          onChange={(selected) => load(selected, search)}
        />
      </>
    );
  };

  return (
    <Dialog
      open
      onClose={onClose}
      aria-labelledby="new-dialog"
      fullWidth
      maxWidth="xs"
      PaperProps={{ className: styles.picker }}
    >
      <DialogTitle className={styles.heading} id="new-dialog">
        {t('dialogModal.newMessage')}
        <IconButton
          type="button"
          aria-label={t('dialogs.close') ?? ''}
          onClick={onClose}
        >
          <CloseRoundedIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent className={styles.content}>
        <SearchField
          search={search}
          autoFocus
          label={t('dialogs.searchFriends') ?? ''}
          onSearch={(value) => load(1, value)}
        />
        {renderFriends()}
      </DialogContent>
    </Dialog>
  );
};

export default NewDialog;
