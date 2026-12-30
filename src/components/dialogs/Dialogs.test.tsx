import { act, fireEvent, screen, within } from '@testing-library/react';
import { Root, createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { MemoryRouter, Route } from 'react-router-dom';

import { api } from 'src/api/api';
import { dialogsApi, messagesPageSize } from 'src/api/dialogsApi';
import { usersApi } from 'src/api/usersApi';
import i18n from 'src/i18n';
import { authActions } from 'src/redux/authReducer';
import { unreadCountsReceived } from 'src/redux/dialogsReducer';
import store from 'src/redux/redux-store';
import { Dialog, MessageType, MessagesListType } from 'src/types';

import Dialogs from './Dialogs';

const photos = { small: null, large: null };
const ada: Dialog = {
  id: 51,
  userId: 2,
  userName: 'Ada',
  photos,
  newMessages: 1,
  lastMessage: 'A new book',
};
const sam: Dialog = {
  id: 92,
  userId: 3,
  userName: 'Sam',
  photos,
  newMessages: 0,
  lastMessage: 'At the station',
};
const message = (id: number): MessageType => ({
  id,
  senderId: 2,
  recipientId: 7,
  body: `Line ${id}`,
  addedAt: '2026-03-20T14:00:00Z',
  viewed: false,
});
const empty = { items: [], totalCount: 0 };
let root: Root;
let container: HTMLDivElement;

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  await i18n.changeLanguage('en');
  store.dispatch(authActions.setUserDataActionCreator(7, null, 'Pat', true));
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  jest.spyOn(dialogsApi, 'getAllDialogs').mockResolvedValue([ada, sam]);
  jest.spyOn(dialogsApi, 'getMessagesList').mockResolvedValue(empty);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  store.dispatch(authActions.endSession());
  jest.restoreAllMocks();
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
});

const mount = async (path = '/Dialogs') => {
  await act(async () => {
    root.render(
      <Provider store={store}>
        <MemoryRouter initialEntries={[path]}>
          <Route exact path="/Dialogs/:id?" component={Dialogs} />
        </MemoryRouter>
      </Provider>
    );
  });
};

const click = async (element: HTMLElement) => {
  await act(async () => {
    fireEvent.click(element);
  });
};

const button = (name: string) => screen.getByRole('button', { name });

test('search and unread filters never open a thread, and links use the companion ID', async () => {
  await mount();
  fireEvent.change(screen.getByRole('searchbox'), {
    target: { value: 'STATION' },
  });
  expect(screen.queryByText('Ada')).toBeNull();
  screen.getByText('Sam');
  await click(button('Clear search'));
  await click(button('Unread'));
  expect(screen.queryByText('Sam')).toBeNull();
  expect(dialogsApi.getMessagesList).not.toHaveBeenCalled();
  await click(screen.getByRole('link', { name: /Ada/ }));
  expect(dialogsApi.getMessagesList).toHaveBeenCalledWith(2, 1);
  expect(store.getState().dialogs.dialogs[0].newMessages).toBe(0);
  screen.getByText('No unread messages');
  expect(screen.getByRole('link', { name: 'Ada' }).getAttribute('href')).toBe(
    '/Profile/2'
  );
  await click(screen.getByRole('link', { name: 'Back to dialogs' }));
  expect(store.getState().dialogs.thread).toBeNull();
});

test('inbox and thread retries recover without silently clearing unread badges', async () => {
  jest.spyOn(dialogsApi, 'getAllDialogs').mockRejectedValueOnce(new Error());
  jest.spyOn(dialogsApi, 'getMessagesList').mockRejectedValueOnce(new Error());
  await mount();
  screen.getByText('Couldn’t load your dialogs.');
  await click(button('Retry'));
  await click(screen.getByRole('link', { name: /Ada/ }));
  expect(store.getState().dialogs.dialogs[0].newMessages).toBe(1);
  screen.getByText('Couldn’t load this conversation.');
  await click(button('Retry'));
  expect(screen.getByRole('status').textContent).toBe('No messages yet');
  expect(store.getState().dialogs.dialogs[0].newMessages).toBe(0);
});

test('switching threads ignores a late response from the previous person', async () => {
  let finish: (value: MessagesListType) => void = () => undefined;
  const late = new Promise<MessagesListType>((resolve) => {
    finish = resolve;
  });
  jest.spyOn(dialogsApi, 'getMessagesList').mockReturnValueOnce(late);
  await mount('/Dialogs/2');
  await click(screen.getByRole('link', { name: /Sam/ }));
  await act(async () => finish({ items: [message(1)], totalCount: 1 }));
  expect(screen.queryByText('Line 1')).toBeNull();
  expect(store.getState().dialogs.thread?.userId).toBe(3);
  expect(screen.getByRole('status').textContent).toBe('No messages yet');
});

test('the first send retains a failed draft, prevents duplicate submission and updates the inbox', async () => {
  const post = jest
    .spyOn(api, 'post')
    .mockResolvedValueOnce({
      data: { resultCode: 1, messages: ['Failed'], data: {} },
    })
    .mockResolvedValueOnce({
      data: {
        resultCode: 0,
        messages: [],
        data: { ...message(4), senderId: 7, recipientId: 3, body: 'Ready' },
      },
    });
  await mount('/Dialogs/3');
  const input = screen.getByRole('textbox');
  fireEvent.change(input, { target: { value: '   ' } });
  expect(button('send').hasAttribute('disabled')).toBe(true);
  fireEvent.change(input, { target: { value: 'a'.repeat(5001) } });
  expect(button('send').hasAttribute('disabled')).toBe(true);
  fireEvent.change(input, { target: { value: 'Ready' } });
  fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });
  expect(post).not.toHaveBeenCalled();
  await click(button('send'));
  screen.getByRole('alert');
  screen.getByDisplayValue('Ready');
  await act(async () => {
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.keyDown(input, { key: 'Enter' });
  });
  expect(post).toHaveBeenCalledTimes(2);
  expect(post).toHaveBeenCalledWith('/dialogs/3/messages', { body: 'Ready' });
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.getAllByText('Ready')).toHaveLength(2);
  expect(store.getState().dialogs.dialogs[0].userId).toBe(3);
  expect(store.getState().dialogs.thread?.messages?.totalCount).toBe(1);
});

test('earlier messages are prepended once and deleting waits for confirmation and success', async () => {
  const items = Array.from({ length: messagesPageSize }, (_, index) =>
    message(index + 2)
  );
  const totalCount = items.length + 1;
  jest
    .spyOn(dialogsApi, 'getMessagesList')
    .mockResolvedValueOnce({ items, totalCount })
    .mockResolvedValueOnce({ items: [message(1), message(2)], totalCount });
  const remove = jest
    .spyOn(dialogsApi, 'deleteMessage')
    .mockRejectedValueOnce(new Error())
    .mockResolvedValue(undefined);
  await mount('/Dialogs/2');
  await click(button('Load earlier messages'));
  expect(dialogsApi.getMessagesList).toHaveBeenLastCalledWith(2, 2);
  expect(store.getState().dialogs.thread?.messages?.items).toEqual([
    message(1),
    ...items,
  ]);
  const first = screen.getAllByRole('button', { name: 'Delete message' })[0];
  await click(first);
  await click(button('Cancel'));
  expect(remove).not.toHaveBeenCalled();
  await click(first);
  const confirm = () =>
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Delete message',
    });
  await click(confirm());
  screen.getByText('Couldn’t delete this message. Please try again.');
  screen.getByText('Line 1');
  await click(confirm());
  expect(remove).toHaveBeenLastCalledWith(1);
  expect(screen.queryByText('Line 1')).toBeNull();
  expect(store.getState().dialogs.thread?.messages?.totalCount).toBe(
    items.length
  );
});

test('a new conversation resolves a followed person and sends to that person', async () => {
  const friend = { id: 6, name: 'Lee', photos, followed: true };
  jest
    .spyOn(usersApi, 'getFriends')
    .mockResolvedValue({ items: [friend], totalCount: 1, error: null });
  const get = jest
    .spyOn(api, 'get')
    .mockResolvedValueOnce({ data: true })
    .mockResolvedValueOnce({ data: { fullName: 'Lee', photos } });
  const send = jest.spyOn(dialogsApi, 'sendMessage').mockResolvedValue({
    ...message(12),
    senderId: 7,
    recipientId: 6,
    body: 'Hello',
  });
  await mount();
  await click(screen.getAllByRole('button', { name: 'New message' })[0]);
  await click(await screen.findByRole('link', { name: /Lee/ }));
  expect(get).toHaveBeenCalledWith('/follow/6');
  expect(dialogsApi.getMessagesList).toHaveBeenCalledWith(6, 1);
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Hello' } });
  await click(button('send'));
  expect(send).toHaveBeenCalledWith(6, 'Hello');
  screen.getByText('Hello');
  expect(dialogsApi.getAllDialogs).toHaveBeenCalledTimes(2);
});

test('overlapping pages after an incoming message still advance to the oldest page', async () => {
  const page = (first: number) =>
    Array.from({ length: messagesPageSize }, (_, index) =>
      message(first + index)
    );
  jest
    .spyOn(dialogsApi, 'getMessagesList')
    .mockResolvedValueOnce({ items: page(22), totalCount: 41 })
    .mockResolvedValueOnce({ items: page(3), totalCount: 42 })
    .mockResolvedValueOnce({ items: [message(1), message(2)], totalCount: 42 });
  await mount('/Dialogs/2');
  await click(button('Load earlier messages'));
  act(() => {
    store.dispatch(unreadCountsReceived([{ userId: 2, newMessages: 1 }]));
  });
  await click(button('Load earlier messages'));
  expect(store.getState().dialogs.dialogs[0].newMessages).toBe(1);
  expect(store.getState().dialogs.dialogs[0].lastMessage).toBe('Line 41');
  expect(dialogsApi.getMessagesList).toHaveBeenLastCalledWith(2, 3);
  expect(screen.queryByText('Load earlier messages')).toBeNull();
  screen.getByText('Line 1');
  screen.getByText('Line 22');
});

test('direct access to an unknown non-friend never enables a new message', async () => {
  jest.spyOn(api, 'get').mockResolvedValueOnce({ data: false });
  await mount('/Dialogs/42');
  expect(dialogsApi.getMessagesList).not.toHaveBeenCalled();
  expect(screen.queryByRole('textbox')).toBeNull();
  await click(screen.getByRole('link', { name: 'Back to dialogs' }));
  screen.getByText('Your messages');
});

test('a background thread stays unread until viewed, then refreshes arrivals without losing a draft', async () => {
  const hidden = jest.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  jest.spyOn(document, 'hasFocus').mockReturnValue(true);
  const read = jest
    .spyOn(dialogsApi, 'getMessagesList')
    .mockResolvedValueOnce(empty)
    .mockResolvedValueOnce({ items: [message(7)], totalCount: 1 });
  await mount('/Dialogs/2');
  expect(read).not.toHaveBeenCalled();
  hidden.mockReturnValue(false);
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(read).toHaveBeenCalledTimes(1);
  fireEvent.change(screen.getByRole('textbox'), {
    target: { value: 'My draft' },
  });
  hidden.mockReturnValue(true);
  await act(async () => {
    store.dispatch(unreadCountsReceived([{ userId: 2, newMessages: 1 }]));
  });
  expect(read).toHaveBeenCalledTimes(1);
  hidden.mockReturnValue(false);
  await act(async () => {
    window.dispatchEvent(new Event('focus'));
  });
  expect(read).toHaveBeenCalledTimes(2);
  screen.getByDisplayValue('My draft');
  expect(screen.getAllByText('Line 7')).toHaveLength(2);
  expect(store.getState().dialogs.dialogs[0].newMessages).toBe(0);
});

test('a new sender in a poll is added to the open inbox without opening their thread', async () => {
  await mount();
  jest
    .spyOn(dialogsApi, 'getAllDialogs')
    .mockResolvedValue([
      { ...sam, id: 101, userId: 5, userName: 'Kim', newMessages: 1 },
      ada,
      sam,
    ]);
  await act(async () => {
    store.dispatch(unreadCountsReceived([{ userId: 5, newMessages: 1 }]));
  });
  screen.getByRole('link', { name: /Kim/ });
  expect(dialogsApi.getMessagesList).not.toHaveBeenCalled();
  expect(dialogsApi.getAllDialogs).toHaveBeenCalledTimes(2);
});
