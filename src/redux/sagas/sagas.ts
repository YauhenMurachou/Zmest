import { all, call, put, takeEvery } from 'redux-saga/effects';
import { dialogsApi } from 'src/api/dialogsApi';
import { usersApi } from 'src/api/usersApi';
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

function* dialogsSaga() {
  yield takeEvery(getDialogsAction, getAllDialogs);
}

function* startDialogsSaga() {
  yield takeEvery(startDialogAction, startDialog);
}

function* getMessagesSaga() {
  yield takeEvery(getMessagesListAction, getMessagesList);
}

function* getTitlesSaga() {
  yield takeEvery(getTitlesAction, getMessagesTitles);
}

function* sendMessageSaga() {
  yield takeEvery(sendMessageAction, sendMessage);
}

// Our watcher
function* getFriendsSaga() {
  yield takeEvery(getFriendsAction, getFriends);
}

export function* rootSaga() {
  yield all([
    dialogsSaga(),
    getMessagesSaga(),
    sendMessageSaga(),
    getFriendsSaga(),
    startDialogsSaga(),
    getTitlesSaga(),
  ]);
}
