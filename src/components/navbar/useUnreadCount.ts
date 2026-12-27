import { createSelector } from '@reduxjs/toolkit';
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRouteMatch } from 'react-router-dom';

import { refreshUnreadCounts } from 'src/redux/dialogsReducer';
import { RootState } from 'src/redux/redux-store';

const refreshIntervalMs = 30_000;

const selectUnreadCount = createSelector(
  (state: RootState) => state.dialogs.dialogs,
  (state: RootState) => state.dialogs.unlistedUnread,
  (dialogs, unlisted) =>
    dialogs.reduce((sum, dialog) => sum + dialog.newMessages, unlisted)
);

export const useUnreadCount = (userId: number | null, isDrawer: boolean) => {
  const dispatch = useDispatch();
  const inDialogs = Boolean(useRouteMatch('/Dialogs'));
  const count = useSelector(selectUnreadCount);

  useEffect(() => {
    if (userId === null) {
      return;
    }

    const refresh = () => {
      if (!document.hidden) {
        dispatch(refreshUnreadCounts());
      }
    };

    // The desktop sidebar mounts with the inbox. The drawer may open much later.
    if (!inDialogs || isDrawer) {
      refresh();
    }
    const timer = window.setInterval(refresh, refreshIntervalMs);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [dispatch, userId, inDialogs, isDrawer]);

  return userId === null ? 0 : count;
};
