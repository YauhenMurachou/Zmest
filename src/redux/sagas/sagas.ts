import { SagaIterator, Task } from 'redux-saga';
import { all, call, cancel, fork, put, take, takeEvery } from 'redux-saga/effects';

import { dialogsApi } from 'src/api/dialogsApi';
import { usersApi } from 'src/api/usersApi';
import { SESSION_ENDED } from 'src/redux/authReducer';
import {
  allDialogsGet,
  getDialogsAction,
  getMessagesListAction,
  getTitlesAction,
  messageAdd,
  messagesListGet,
  messagesTitlesGet,
  sendMessageAction,
  startDialogAction,
} from 'src/redux/dialogsReducer';
import { friendsGet, getFriendsAction } from 'src/redux/friendsReducer';
import {
  Dialog,
  FriendsType,
  ID,
  MessagesListType,
  MessageType,
  NewMessage,
} from 'src/types';

function* getAllDialogs() {
  const allDialogs: Dialog[] = yield call(() => dialogsApi.getAllDialogs());
  yield put(allDialogsGet(allDialogs));
}

function* startDialog(action: { payload: ID }) {
  const dialog: Dialog = yield call(() =>
    dialogsApi.startDialog(action.payload.id)
  );
  console.log('startDialog', dialog); //TODO
}

function* getMessagesList(action: {
  payload: {
    id: number;
    page?: number;
  };
}) {
  const messagesList: MessagesListType = yield call(() =>
    dialogsApi.getMessagesList(action.payload.id, action.payload.page)
  );
  yield put(messagesListGet(messagesList));
}

function* getMessagesTitles(action: { payload: ID }) {
  const messagesList: MessagesListType = yield call(() =>
    dialogsApi.getMessagesList(action.payload.id)
  );
  const title = [action.payload.id, messagesList.items.pop()?.body as string];
  yield put(messagesTitlesGet(title));
}

function* sendMessage(action: { payload: NewMessage }) {
  const { id, body } = action.payload;
  const sentMessage: MessageType = yield call(() =>
    dialogsApi.sendMessage(id, body)
  );
  yield put(messageAdd(sentMessage));
}

// Our worker
function* getFriends() {
  const friends: FriendsType = yield call(() => usersApi.getFriends());
  yield put(friendsGet(friends.items));
}

function* watchSession() {
  yield all([
    takeEvery(getDialogsAction, getAllDialogs),
    takeEvery(getMessagesListAction, getMessagesList),
    takeEvery(sendMessageAction, sendMessage),
    takeEvery(getFriendsAction, getFriends),
    takeEvery(startDialogAction, startDialog),
    takeEvery(getTitlesAction, getMessagesTitles),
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
