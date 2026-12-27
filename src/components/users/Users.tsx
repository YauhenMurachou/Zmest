import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded';
import PeopleOutlineRoundedIcon from '@mui/icons-material/PeopleOutlineRounded';
import PersonSearchOutlinedIcon from '@mui/icons-material/PersonSearchOutlined';
import { Button, CircularProgress, Tab, Tabs } from '@mui/material';
import { FC, RefObject, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import SearchField from 'src/components/common/atoms/searchField/SearchField';
import UsersPagination from 'src/components/common/atoms/usersPagination/UsersPagination';
import DialogModalWrapper from 'src/components/common/molecules/dialogModalWrapper/DialogModalWrapper';
import UserItem from 'src/components/common/molecules/userItem/UserItem';
import { usersPageSize } from 'src/redux/usersReducer';
import { UserType } from 'src/types';
import { calculatePagesCount } from 'src/utils/users';

import styles from './Users.module.css';

type Props = {
  friends: boolean;
  heading: RefObject<HTMLHeadingElement>;
  search: string;
  onSearch: (value: string) => void;
  users: UserType[];
  total: number;
  page: number;
  loading: boolean;
  failed: boolean;
  onPageChange: (page: number) => void;
};

const Users: FC<Props> = ({
  friends,
  heading,
  search,
  onSearch,
  users,
  total,
  page,
  loading,
  failed,
  onPageChange,
}) => {
  const { t } = useTranslation();
  const [companion, setCompanion] = useState<UserType>();
  const pages = calculatePagesCount(total, usersPageSize);
  const first = (page - 1) * usersPageSize + 1;
  const active = friends ? 'friends' : 'all';
  const count = !loading && !failed && (
    <span className={styles.count} aria-hidden="true">
      {total}
    </span>
  );

  const renderResults = () => {
    if (loading) {
      return (
        <div className={styles.notice}>
          <CircularProgress size={28} aria-label={t('users.loading') ?? ''} />
        </div>
      );
    }
    if (failed) {
      return (
        <div className={styles.notice} role="alert">
          <p>{t('users.loadFailed')}</p>
          <Button type="button" onClick={() => onPageChange(page)}>
            {t('chat.retry')}
          </Button>
        </div>
      );
    }
    if (!users.length) {
      return (
        <div className={styles.notice} role="status">
          <PersonSearchOutlinedIcon className={styles.emptyIcon} />
          {search.trim() ? (
            <>
              <h2>{t('users.nothing')}</h2>
              <Button type="button" onClick={() => onSearch('')}>
                {t('dialogs.clear')}
              </Button>
            </>
          ) : (
            <>
              <h2>{t(friends ? 'users.noFriends' : 'users.empty')}</h2>
              {friends && (
                <Button component={Link} to="/Users">
                  {t('dialogs.findFriends')}
                </Button>
              )}
            </>
          )}
        </div>
      );
    }
    return (
      <>
        <ul className={styles.list}>
          {users.map((user) => (
            <UserItem key={user.id} user={user} onMessage={setCompanion} />
          ))}
        </ul>
        {pages > 1 && (
          <footer className={styles.footer}>
            <span>
              {t('users.range', {
                first,
                last: first + users.length - 1,
                total,
              })}
            </span>
            <UsersPagination
              currentPage={page}
              pagesCount={pages}
              onChange={onPageChange}
            />
          </footer>
        )}
      </>
    );
  };

  return (
    <main className={styles.page}>
      <div className={styles.heading}>
        <h1 ref={heading} tabIndex={-1}>
          {t('navbar.users')}
        </h1>
        <SearchField
          search={search}
          onSearch={onSearch}
          label={t(friends ? 'dialogs.searchFriends' : 'users.search') ?? ''}
        />
      </div>
      <Tabs
        value={active}
        className={styles.tabs}
        aria-label={t('navbar.users') ?? ''}
      >
        <Tab
          component={Link}
          to="/Users"
          value="all"
          id="people-all"
          aria-controls="people-list"
          icon={<PeopleOutlineRoundedIcon />}
          iconPosition="start"
          label={
            <>
              {t('users.all')}
              {!friends && count}
            </>
          }
        />
        <Tab
          component={Link}
          to="/Friends"
          value="friends"
          id="people-friends"
          aria-controls="people-list"
          icon={<FavoriteBorderRoundedIcon />}
          iconPosition="start"
          label={
            <>
              {t('navbar.friends')}
              {friends && count}
            </>
          }
        />
      </Tabs>
      <section
        id="people-list"
        role="tabpanel"
        aria-labelledby={`people-${active}`}
        aria-busy={loading}
      >
        {renderResults()}
      </section>
      <DialogModalWrapper
        companion={companion}
        onClose={() => setCompanion(undefined)}
      />
    </main>
  );
};

export default Users;
