import { configureStore } from '@reduxjs/toolkit';
import { Action, combineReducers } from 'redux';
import createSagaMiddleware from 'redux-saga';
import { ThunkAction } from 'redux-thunk';

import { appReducer } from 'src/redux/appReducer';
import { SESSION_ENDED, authReducer } from 'src/redux/authReducer';
import { chatReducer } from 'src/redux/chatReducer';
import dialogsReducer from 'src/redux/dialogsReducer';
import friendsReducer from 'src/redux/friendsReducer';
import { profilePageReducer } from 'src/redux/profilePageReducer';
import { rootSaga } from 'src/redux/sagas/sagas';
import usersReducer from 'src/redux/usersReducer';

const combinedReducer = combineReducers({
  profilePage: profilePageReducer,
  users: usersReducer,
  auth: authReducer,
  appReducer: appReducer,
  chat: chatReducer,
  dialogs: dialogsReducer,
  friends: friendsReducer,
});

// A new account must not inherit the previous profile, dialogs or friends.
const reducer: typeof combinedReducer = (state, action) => {
  if (state && action.type === SESSION_ENDED) {
    return { ...combinedReducer(undefined, action), appReducer: state.appReducer };
  }
  return combinedReducer(state, action);
};

export type CommonActionTypes<T> = T extends {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: (...args: any[]) => infer U;
}
  ? U
  : never;

export type CommonThunkType<
  ActionsType extends Action,
  P = Promise<void>
> = ThunkAction<P, RootState, unknown, ActionsType>;

const sagaMiddleware = createSagaMiddleware();

const store = configureStore({
  reducer,
  middleware: (defaultMiddleware) => defaultMiddleware().concat(sagaMiddleware),
});

sagaMiddleware.run(rootSaga);

export type RootState = ReturnType<typeof reducer>;
export type AppDispatch = typeof store.dispatch;

export default store;
