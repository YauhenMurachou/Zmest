import { FC, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Redirect, useRouteMatch } from 'react-router-dom';

import { useDebounce } from 'src/hooks/useDebounce';
import { AppDispatch, RootState } from 'src/redux/redux-store';
import { directoryClosed, getUsersThunkCreator } from 'src/redux/usersReducer';

import Users from './Users';

const UsersContainer: FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const isAuth = useSelector((state: RootState) => state.auth.isAuth);
  const { query, status, users, totalUsersCount } = useSelector(
    (state: RootState) => state.users
  );
  const friends = Boolean(useRouteMatch('/Friends'));
  const [search, setSearch] = useState('');
  const term = useDebounce(search.trim(), 250);
  const waiting = search.trim() !== term;
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (isAuth && !waiting) {
      dispatch(getUsersThunkCreator({ page: 1, term, friends }));
    }
    return () => {
      dispatch(directoryClosed());
    };
  }, [dispatch, friends, isAuth, term, waiting]);

  if (!isAuth) {
    return <Redirect to="/Login" />;
  }

  const page = query?.page ?? 1;
  const loading =
    waiting ||
    query?.friends !== friends ||
    query.term !== term ||
    status === 'loading';
  const loadPage = (selected: number) => {
    dispatch(getUsersThunkCreator({ page: selected, term, friends }));
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView?.({ block: 'start' });
  };

  return (
    <Users
      friends={friends}
      heading={heading}
      search={search}
      onSearch={setSearch}
      users={users}
      total={totalUsersCount}
      page={page}
      loading={loading}
      failed={status === 'error'}
      onPageChange={loadPage}
    />
  );
};

export default UsersContainer;
