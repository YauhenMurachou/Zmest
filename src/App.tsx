import { Drawer, useMediaQuery } from '@mui/material';
import { FC, Suspense, lazy, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Redirect, Route, Switch } from 'react-router-dom';

import { subscribeToSessionExpiry } from 'src/api/api';
import { subscribeToSessionChange } from 'src/api/sessionToken';
import CorseError from 'src/components/common/atoms/corseError/CorseError';
import Loader from 'src/components/common/atoms/loader/Loader';
import ServerWait from 'src/components/common/molecules/serverWait/ServerWait';
import { useMessageNotifications } from 'src/hooks/useMessageNotifications';
import { MaterialProvider } from 'src/providers/MaterialProvider';
import { initializedThunkCreator } from 'src/redux/appReducer';
import { clearSession } from 'src/redux/authReducer';
import {
  startMessagesThunkCreator,
  stopMessagesThunkCreator,
} from 'src/redux/chatReducer';
import { RootState } from 'src/redux/redux-store';

import styles from './App.module.css';

const Header = lazy(() => import('./components/header/Header'));
const Navbar = lazy(() => import('./components/navbar/Navbar'));
const ProfileContainer = lazy(
  () => import('./components/profile/ProfileContainer')
);
const Dialogs = lazy(() => import('./components/dialogs/Dialogs'));
const StartPage = lazy(
  () => import('./components/common/atoms/startPage/StartPage')
);
const Settings = lazy(() => import('./components/settings/Settings'));
const UsersContainer = lazy(() => import('./components/users/UsersContainer'));
const Login = lazy(() => import('./components/login/Login'));
const ChatPage = lazy(() => import('./components/chat/ChatPageDefaultExport'));
const NotFound = lazy(() => import('./components/not-found/NotFound'));

const AppLayout: FC<{ children: React.ReactNode }> = ({ children }) => {
  const compact = useMediaQuery('(max-width: 760px)');
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <div className={styles.appWrapper}>
      <Header onOpenMenu={compact ? () => setMenuOpen(true) : undefined} />
      {compact ? (
        <Drawer open={menuOpen} onClose={closeMenu}>
          <Navbar onClose={closeMenu} />
        </Drawer>
      ) : (
        <Navbar />
      )}
      <div className={styles.appWrapperContent}>{children}</div>
    </div>
  );
};

const appRoutes = [
  { path: '/Dialogs/:id?', exact: true, component: Dialogs },
  { path: '/Profile/:userId?', exact: true, component: ProfileContainer },
  { path: '/Settings', exact: true, component: Settings },
  {
    path: '/:directory(Users|Friends)',
    exact: true,
    component: UsersContainer,
  },
  { path: '/Chat', exact: true, component: ChatPage },
  { path: '/', exact: true, component: StartPage },
];

const App: FC = () => {
  const dispatch = useDispatch();
  const { isInitialized, isCorseError } = useSelector(
    (state: RootState) => state.appReducer
  );
  const sessionUserId = useSelector((state: RootState) =>
    state.auth.isAuth ? state.auth.userId : null
  );

  useMessageNotifications(sessionUserId);

  useEffect(() => {
    dispatch(initializedThunkCreator());
  }, [dispatch]);

  useEffect(() => {
    if (sessionUserId !== null) {
      return subscribeToSessionExpiry(() => dispatch(clearSession()));
    }
  }, [dispatch, sessionUserId]);

  useEffect(() => {
    if (sessionUserId === null) {
      return;
    }

    dispatch(startMessagesThunkCreator());
    const unsubscribe = subscribeToSessionChange(() => {
      // The socket and any drafts belong to the previous account. Reinitialise
      // from storage without clearing the new token written by the other tab.
      dispatch(stopMessagesThunkCreator());
      window.location.reload();
    });
    return () => {
      unsubscribe();
      dispatch(stopMessagesThunkCreator());
    };
  }, [dispatch, sessionUserId]);

  return (
    <MaterialProvider>
      {isInitialized && (
        <Suspense fallback={<Loader isFetching />}>
          <Switch>
            <Route path="/login" component={Login} />
            {appRoutes.map(({ path, exact, component: Component }) => (
              <Route
                key={path}
                path={path}
                exact={exact}
                render={() => {
                  if (sessionUserId === null) {
                    return <Redirect to="/login" />;
                  }
                  return (
                    <AppLayout>
                      <Component />
                    </AppLayout>
                  );
                }}
              />
            ))}
            <Route component={NotFound} />
          </Switch>
        </Suspense>
      )}

      {!isInitialized && !isCorseError && <ServerWait fullPage />}
      {!isInitialized && isCorseError && <CorseError />}
    </MaterialProvider>
  );
};

export default App;
