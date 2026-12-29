import { chatApi } from 'src/api/chatApi';
import i18n from 'src/i18n';
import { authActions } from 'src/redux/authReducer';
import { startMessagesThunkCreator } from 'src/redux/chatReducer';
import store from 'src/redux/redux-store';

import {
  receiveNotification,
  startNotifications,
} from './messageNotifications';
import { setPreference } from './preferences';
import * as sounds from './sounds';

const nativeNotification = Object.getOwnPropertyDescriptor(
  window,
  'Notification'
);
const notification = Object.assign(jest.fn(), {
  requestPermission: jest.fn(),
  permission: 'default',
});
let stop: () => void;

beforeEach(async () => {
  await i18n.changeLanguage('en');
  Object.defineProperty(window, 'Notification', {
    configurable: true,
    value: notification,
  });
  notification.mockImplementation(() => ({
    close: jest.fn(),
    onclick: jest.fn(),
  }));
  notification.permission = 'default';
  jest.spyOn(sounds, 'playSound').mockResolvedValue(true);
  jest.spyOn(document, 'hasFocus').mockReturnValue(true);
  stop = startNotifications(7);
});

afterEach(() => {
  stop();
  store.dispatch(authActions.endSession());
  localStorage.clear();
  window.location.hash = '';
  if (nativeNotification) {
    Object.defineProperty(window, 'Notification', nativeNotification);
  } else {
    Reflect.deleteProperty(window, 'Notification');
  }
  jest.restoreAllMocks();
});

const count = (newMessages: number, userId = 2) =>
  receiveNotification({ type: 'counts', items: [{ userId, newMessages }] });

test('private alerts skip backlog, own messages, unchanged counts and the open conversation', () => {
  count(3);
  count(3);
  count(1);
  count(1, 7);
  window.location.hash = '/dialogs/2?test';
  count(2);
  expect(sounds.playSound).not.toHaveBeenCalled();
  count(1, 4);
  expect(sounds.playSound).toHaveBeenCalledWith('dialogs');
  count(1, 4);
  receiveNotification({ type: 'read', id: 4 });
  count(1, 4);
  expect(sounds.playSound).toHaveBeenCalledTimes(2);
  expect(notification).not.toHaveBeenCalled();
});

test('chat skips history, echoes, duplicate frames and active rooms but alerts when hidden', () => {
  const start = jest
    .spyOn(chatApi, 'start')
    .mockImplementation(() => undefined);
  store.dispatch(authActions.setUserDataActionCreator(7, null, null, true));
  store.dispatch(startMessagesThunkCreator());
  const { onHistory, onMessage } = start.mock.calls[0][0];
  const message = {
    id: 1,
    userId: 2,
    message: 'Hello',
    userName: 'Alex',
    photo: null,
  };
  setPreference(7, 'chat', 'sound', true);
  onHistory([message]);
  onMessage(message);
  onMessage({ ...message, id: 2, userId: 7 });
  window.location.hash = '/CHAT';
  onMessage({ ...message, id: 3 });
  expect(sounds.playSound).not.toHaveBeenCalled();
  jest.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  onMessage({ ...message, id: 4 });
  onMessage({ ...message, id: 4 });
  expect(sounds.playSound).toHaveBeenCalledTimes(1);
  expect(sounds.playSound).toHaveBeenCalledWith('chat');
});

test('chat never prompts on arrival or includes message content or a remote icon', () => {
  setPreference(7, 'chat', 'browser', true);
  receiveNotification({ type: 'chat', id: 8 });
  expect(notification).not.toHaveBeenCalled();
  expect(notification.requestPermission).not.toHaveBeenCalled();
  notification.permission = 'granted';
  receiveNotification({ type: 'chat', id: 9 });
  expect(notification).toHaveBeenCalledWith(i18n.t('chat.newMessage'), {
    silent: true,
    tag: 'zmest:alerts:7:chat',
  });
  expect(sounds.playSound).not.toHaveBeenCalled();
  jest.spyOn(window, 'focus').mockImplementation(() => undefined);
  notification.mock.results[0].value.onclick();
  expect(window.location.hash).toBe('#/Chat');
});

test('a silent private notification opens the right thread and cannot navigate after logout', () => {
  notification.permission = 'granted';
  setPreference(7, 'dialogs', 'sound', false);
  setPreference(7, 'dialogs', 'browser', true);
  count(0);
  count(1);
  expect(notification).toHaveBeenCalledWith('New private message', {
    silent: true,
    tag: 'zmest:alerts:7:dialogs',
  });
  expect(sounds.playSound).not.toHaveBeenCalled();
  jest.spyOn(window, 'focus').mockImplementation(() => undefined);
  const alert = notification.mock.results[0].value;
  alert.onclick();
  expect(window.location.hash).toBe('#/Dialogs/2');
  stop();
  window.location.hash = '/login';
  alert.onclick();
  expect(window.location.hash).toBe('#/login');
  expect(window.focus).toHaveBeenCalledTimes(1);
});

test('another tab for the same account skips already delivered events', () => {
  setPreference(7, 'chat', 'sound', true);
  receiveNotification({ type: 'chat', id: 10 });
  count(0);
  count(1);
  stop();
  stop = startNotifications(7);
  receiveNotification({ type: 'chat', id: 10 });
  count(1);
  count(1);
  expect(sounds.playSound).toHaveBeenCalledTimes(2);
  receiveNotification({ type: 'chat', id: 11 });
  expect(sounds.playSound).toHaveBeenCalledTimes(3);
});

test('a full store cannot replay a previously delivered alert on every poll', () => {
  count(0);
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('Storage full');
  });
  count(1);
  count(1);
  expect(sounds.playSound).toHaveBeenCalledTimes(1);
});

test('a single poll groups new arrivals and ignores changes from a conversation open in another tab', async () => {
  const locks = {
    request: jest.fn(async (_key: string, handler: () => Promise<void>) =>
      handler()
    ),
    query: jest
      .fn()
      .mockResolvedValue({ held: [{ name: 'zmest:alerts:7/Dialogs/2' }] }),
  };
  Object.defineProperty(navigator, 'locks', {
    configurable: true,
    value: locks,
  });
  try {
    count(0);
    await locks.request.mock.results[0].value;
    count(1);
    await locks.request.mock.results[1].value;
    expect(sounds.playSound).not.toHaveBeenCalled();
    receiveNotification({
      type: 'counts',
      items: [2, 3, 4].map((userId) => ({ userId, newMessages: 2 })),
    });
    await locks.request.mock.results[2].value;
    expect(sounds.playSound).toHaveBeenCalledTimes(1);
  } finally {
    Reflect.deleteProperty(navigator, 'locks');
  }
});
