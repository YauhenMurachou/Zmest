import { createSelector } from '@reduxjs/toolkit';
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { refreshUnreadCounts } from 'src/redux/dialogsReducer';
import { RootState } from 'src/redux/redux-store';

const selectUnreadCount = createSelector(
  (state: RootState) => state.dialogs.dialogs,
  (state: RootState) => state.dialogs.unlistedUnread,
  (dialogs, unlisted) =>
    dialogs.reduce((sum, dialog) => sum + dialog.newMessages, unlisted)
);

export const useUnreadCount = (userId: number | null, isDrawer: boolean) => {
  const dispatch = useDispatch();
  const count = useSelector(selectUnreadCount);

  useEffect(() => {
    if (userId !== null && isDrawer) {
      dispatch(refreshUnreadCounts());
    }
  }, [dispatch, userId, isDrawer]);

  return userId === null ? 0 : count;
};
