import { SagaIterator, Task } from 'redux-saga';
import {
  all,
  call,
  cancel,
  fork,
  put,
  race,
  take,
  takeEvery,
  takeLatest,
} from 'redux-saga/effects';

import { NewMessagesCount } from 'src/api/api';
import { dialogsApi } from 'src/api/dialogsApi';
import { usersApi } from 'src/api/usersApi';
import { receiveNotification } from 'src/notifications/messageNotifications';
import { SESSION_ENDED } from 'src/redux/authReducer';
import {
  allDialogsGet,
  dialogsFailed,
  getDialogsAction,
  getMessagesListAction,
  messagesFailed,
  messagesListGet,
  refreshUnreadCounts,
  unreadCountsReceived,
} from 'src/redux/dialogsReducer';
import { friendsGet, getFriendsAction } from 'src/redux/friendsReducer';
import { Dialog, FriendsType, MessagesListType } from 'src/types';

function* getAllDialogs() {
  try {
    const dialogs: Dialog[] = yield call(dialogsApi.getAllDialogs);
    receiveNotification({ type: 'counts', items: dialogs });
    yield put(allDialogsGet(dialogs));
  } catch {
    yield put(dialogsFailed());
  }
}

function* getUnreadCounts() {
  try {
    // A later inbox response or successful read supersedes this snapshot.
    const { counts }: { counts?: NewMessagesCount[] } = yield race({
      counts: call(dialogsApi.getNewMessagesCount),
      updated: take([allDialogsGet, messagesListGet]),
    });
    if (counts) {
      receiveNotification({ type: 'counts', items: counts });
      yield put(unreadCountsReceived(counts));
    }
  } catch {
    // Keep the last known count until the next refresh.
  }
}

function* getMessagesList({
  payload,
}: ReturnType<typeof getMessagesListAction>) {
  try {
    const messages: MessagesListType = yield call(
      dialogsApi.getMessagesList,
      payload.userId,
      payload.page
    );
    receiveNotification({ type: 'read', id: payload.userId });
    yield put(messagesListGet({ ...payload, ...messages }));
  } catch {
    yield put(messagesFailed(payload));
  }
}

function* getFriends() {
  const friends: FriendsType = yield call(() => usersApi.getFriends());
  yield put(friendsGet(friends.items));
}

function* watchSession() {
  yield all([
    takeLatest(getDialogsAction, getAllDialogs),
    takeLatest(refreshUnreadCounts, getUnreadCounts),
    takeLatest(getMessagesListAction, getMessagesList),
    takeEvery(getFriendsAction, getFriends),
  ]);
}

export function* rootSaga(): SagaIterator<void> {
  while (true) {
    const watchers: Task = yield fork(watchSession);
    yield take(SESSION_ENDED);
    // Drop pending dialog and friend requests before starting the next session.
    yield cancel(watchers);
  }
}
