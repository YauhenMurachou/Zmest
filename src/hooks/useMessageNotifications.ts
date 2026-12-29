import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { useRouteMatch } from 'react-router-dom';

import { startNotifications } from 'src/notifications/messageNotifications';
import { refreshUnreadCounts } from 'src/redux/dialogsReducer';

const refreshIntervalMs = 30_000;

export const useMessageNotifications = (userId: number | null) => {
  const dispatch = useDispatch();
  const inDialogs = Boolean(useRouteMatch('/Dialogs'));

  useEffect(() => {
    if (userId !== null) {
      return startNotifications(userId);
    }
  }, [userId]);

  useEffect(() => {
    if (userId === null) {
      return;
    }
    const refresh = () => dispatch(refreshUnreadCounts());
    const onVisible = () => {
      if (!document.hidden) {
        refresh();
      }
    };
    // Loading the inbox already provides a full unread snapshot.
    if (!inDialogs) {
      refresh();
    }
    const timer = window.setInterval(refresh, refreshIntervalMs);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [dispatch, userId, inDialogs]);
};
