import { act, fireEvent, screen } from '@testing-library/react';
import { createMemoryHistory } from 'history';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Router, Switch } from 'react-router-dom';

import App from 'src/App';
import { api } from 'src/api/api';
import { dialogsApi } from 'src/api/dialogsApi';
import i18n from 'src/i18n';
import { authActions } from 'src/redux/authReducer';
import {
  startMessagesThunkCreator,
  stopMessagesThunkCreator,
} from 'src/redux/chatReducer';
import store from 'src/redux/redux-store';

import { ChatPage } from './ChatPage';

jest.mock('src/components/login/Login', () => () => 'Sign in');

class ChatSocket {
  static instances: ChatSocket[] = [];
  onopen?: () => void;
  onmessage?: (event: MessageEvent) => void;
  onclose?: () => void;
  send = jest.fn();
  close = jest.fn();

  constructor(readonly url: string) {
    ChatSocket.instances.push(this);
  }

  receive(frame: unknown) {
    this.onmessage?.(
      new MessageEvent('message', { data: JSON.stringify(frame) })
    );
  }
}

const nativeSocket = window.WebSocket;
const nativeScroll = Element.prototype.scrollIntoView;
const ticket = { data: { resultCode: 0, data: { ticket: 'single-use' } } };
const message = {
  id: 1,
  userId: 7,
  userName: 'Ada',
  photo: null,
  message: 'Hello',
};

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  await i18n.changeLanguage('en');
  Object.defineProperty(window, 'WebSocket', {
    configurable: true,
    value: ChatSocket,
  });
  Element.prototype.scrollIntoView = jest.fn();
  store.dispatch(authActions.setUserDataActionCreator(7, null, null, true));
});

afterEach(() => {
  store.dispatch(stopMessagesThunkCreator());
  store.dispatch(authActions.setUserDataActionCreator(null, null, null, false));
  Object.defineProperty(window, 'WebSocket', {
    configurable: true,
    value: nativeSocket,
  });
  Element.prototype.scrollIntoView = nativeScroll;
  ChatSocket.instances = [];
  jest.useRealTimers();
  jest.restoreAllMocks();
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
});

const mountChat = () => {
  const container = document.body.appendChild(document.createElement('div'));
  const root = createRoot(container);
  act(() =>
    root.render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/Chat']}>
          <Switch>
            <Route path="/Login">Sign in</Route>
            <Route path="/Chat" component={ChatPage} />
          </Switch>
        </MemoryRouter>
      </Provider>
    )
  );
  return () => {
    act(() => root.unmount());
    container.remove();
  };
};

test('a failed connection offers retry and an empty room accepts messages', async () => {
  const post = jest
    .spyOn(api, 'post')
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce(ticket)
    .mockRejectedValueOnce(new Error('Send failed'))
    .mockResolvedValueOnce({ data: { resultCode: 0, data: { id: 1 } } });
  const unmount = mountChat();
  try {
    screen.getByRole('progressbar');
    await act(async () => {
      store.dispatch(startMessagesThunkCreator());
    });
    screen.getByRole('alert');
    expect(screen.queryByRole('progressbar')).toBeNull();
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'Hello' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(post).toHaveBeenCalledTimes(1);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    });
    expect(ChatSocket.instances).toHaveLength(1);
    const socket = ChatSocket.instances[0];
    expect(socket.url).toMatch(/^wss?:\/\/[^/]+\/api\/chat$/);
    socket.onopen?.();
    expect(socket.send).toHaveBeenCalledWith('single-use');
    act(() => socket.receive({ type: 'history', messages: [] }));
    screen.getByText(/No messages yet/);

    await act(async () => {
      fireEvent.keyDown(input, { key: 'Enter' });
    });
    screen.getByText(/Couldn’t send/);
    expect(screen.getByDisplayValue('Hello')).toBe(input);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'send' }));
    });
    expect(screen.queryByDisplayValue('Hello')).toBeNull();
    expect(post).toHaveBeenLastCalledWith(
      '/chat/messages',
      { message: 'Hello' },
      expect.any(Object)
    );
    act(() => socket.receive({ type: 'message', message }));
    screen.getByText('Hello');
    expect(screen.queryByText(/No messages yet/)).toBeNull();
    await act(async () => {
      await i18n.changeLanguage('by');
    });
    act(() => socket.onclose?.());
    screen.getByRole('button', { name: 'Паўтарыць' });
  } finally {
    unmount();
  }
});

test('a slow ticket request gets the full socket handshake window after wake-up', async () => {
  jest.useFakeTimers();
  jest
    .spyOn(api, 'post')
    .mockImplementationOnce(
      () => new Promise((resolve) => setTimeout(() => resolve(ticket), 45000))
    );
  await act(async () => {
    store.dispatch(startMessagesThunkCreator());
    jest.advanceTimersByTime(45000);
  });
  const socket = ChatSocket.instances[0];
  expect(socket.close).not.toHaveBeenCalled();
  socket.receive({ type: 'history', messages: [message] });
  expect(store.getState().chat.messages).toEqual([message]);
});

test('a silent socket times out, and stopping cancels reconnects and clears history', async () => {
  jest.useFakeTimers();
  const post = jest.spyOn(api, 'post').mockResolvedValue(ticket);
  await act(async () => {
    store.dispatch(startMessagesThunkCreator());
  });
  const first = ChatSocket.instances[0];
  first.onopen?.();
  jest.advanceTimersByTime(10000);
  expect(store.getState().chat.status).toBe('error');
  expect(first.close).toHaveBeenCalledTimes(1);

  await act(async () => {
    store.dispatch(startMessagesThunkCreator());
  });
  const second = ChatSocket.instances[1];
  second.receive({ type: 'history', messages: [message] });
  second.onclose?.();
  await act(async () => {
    jest.advanceTimersByTime(3000);
  });
  const third = ChatSocket.instances[2];
  third.receive({ type: 'history', messages: [message] });
  expect(store.getState().chat.messages).toEqual([message]);
  third.onclose?.();
  store.dispatch(stopMessagesThunkCreator());
  jest.runOnlyPendingTimers();
  expect(post).toHaveBeenCalledTimes(3);
  expect(store.getState().chat.messages).toEqual([]);
});

test('stopping before the ticket arrives prevents a stale connection', async () => {
  jest.spyOn(api, 'post').mockResolvedValue(ticket);
  await act(async () => {
    store.dispatch(startMessagesThunkCreator());
    store.dispatch(stopMessagesThunkCreator());
  });
  expect(ChatSocket.instances).toHaveLength(0);
});

test('one chat connection survives route changes and stops on logout', async () => {
  jest.spyOn(dialogsApi, 'getNewMessagesCount').mockResolvedValue([]);
  const post = jest.spyOn(api, 'post').mockResolvedValue(ticket);
  store.dispatch(authActions.setUserDataActionCreator(null, null, null, false));
  const history = createMemoryHistory({ initialEntries: ['/Chat'] });
  const container = document.body.appendChild(document.createElement('div'));
  const root = createRoot(container);
  try {
    await act(async () => {
      root.render(
        <Provider store={store}>
          <Router history={history}>
            <App />
          </Router>
        </Provider>
      );
    });
    screen.getByText('Sign in');
    expect(post).not.toHaveBeenCalled();

    await act(async () => {
      store.dispatch(
        authActions.setUserDataActionCreator(7, null, 'Ada', true)
      );
      history.push('/Chat');
    });
    const socket = ChatSocket.instances[0];
    act(() => socket.receive({ type: 'history', messages: [message] }));
    screen.getByText('Hello');
    await act(async () => {
      history.push('/other');
    });
    await act(async () => {
      history.goBack();
    });
    screen.getByText('Hello');
    expect(post).toHaveBeenCalledTimes(1);
    expect(socket.close).not.toHaveBeenCalled();

    await act(async () => {
      store.dispatch(
        authActions.setUserDataActionCreator(null, null, null, false)
      );
    });
    screen.getByText('Sign in');
    expect(socket.close).toHaveBeenCalledTimes(1);
    expect(store.getState().chat.messages).toEqual([]);
  } finally {
    act(() => root.unmount());
    container.remove();
  }
});

test('search, hide and undo work with plain text and survive a room reconnect', async () => {
  jest.spyOn(api, 'post').mockResolvedValue(ticket);
  const item = {
    ...message,
    userId: 14,
    userName: 'Anya',
    photo: 'https://example.invalid/avatar.webp',
    message: '<b>Hello</b>',
    createdAt: new Date().toISOString(),
  };
  const history = { type: 'history', messages: [item, item] };
  const unmount = mountChat();
  try {
    await act(async () => {
      store.dispatch(startMessagesThunkCreator());
    });
    const first = ChatSocket.instances[0];
    act(() => {
      first.receive(history);
      first.receive({ type: 'message', message: item });
    });
    expect(screen.getAllByText('<b>Hello</b>')).toHaveLength(1);
    expect(document.querySelector('img')).toBeNull();
    expect(document.querySelector('time')?.dateTime).toBe(item.createdAt);
    screen.getByText('Today');
    expect(
      screen.getAllByRole('link', { name: 'Anya' })[0].getAttribute('href')
    ).toBe('/Profile/14');

    const search = screen.getByRole('searchbox');
    fireEvent.change(search, { target: { value: 'absent' } });
    screen.getByText('No matches found');
    fireEvent.change(search, { target: { value: 'ANYA' } });
    screen.getByText('<b>Hello</b>');
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hide for me' }));
    expect(screen.queryByText('<b>Hello</b>')).toBeNull();

    await act(async () => {
      store.dispatch(startMessagesThunkCreator());
    });
    act(() => ChatSocket.instances[1].receive(history));
    expect(screen.queryByText('<b>Hello</b>')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    screen.getByText('<b>Hello</b>');
  } finally {
    unmount();
  }
});

test('bad frames stop the stream and stale socket callbacks cannot repopulate history', async () => {
  jest.spyOn(api, 'post').mockResolvedValue(ticket);
  await act(async () => {
    store.dispatch(startMessagesThunkCreator());
  });
  const first = ChatSocket.instances[0];
  const late = first.onmessage;
  first.receive({ type: 'history', messages: [{ ...message, id: -1 }] });
  expect(store.getState().chat.status).toBe('error');
  expect(first.close).toHaveBeenCalledTimes(1);
  late?.(
    new MessageEvent('message', {
      data: JSON.stringify({ type: 'history', messages: [message] }),
    })
  );
  expect(store.getState().chat.messages).toEqual([]);

  await act(async () => {
    store.dispatch(startMessagesThunkCreator());
  });
  ChatSocket.instances[1].receive({
    type: 'history',
    messages: Array(101).fill(message),
  });
  expect(store.getState().chat.status).toBe('error');
  expect(store.getState().chat.messages).toEqual([]);
});

test('rate limiting keeps the draft and sending ignores blank, oversized and composing input', async () => {
  const post = jest
    .spyOn(api, 'post')
    .mockResolvedValueOnce(ticket)
    .mockRejectedValueOnce({ isAxiosError: true, response: { status: 429 } });
  const unmount = mountChat();
  try {
    await act(async () => {
      store.dispatch(startMessagesThunkCreator());
    });
    act(() =>
      ChatSocket.instances[0].receive({ type: 'history', messages: [] })
    );
    const input = screen.getByRole('textbox');
    for (const value of ['   ', 'x'.repeat(2001)]) {
      fireEvent.change(input, { target: { value } });
      fireEvent.keyDown(input, { key: 'Enter' });
    }
    fireEvent.change(input, { target: { value: 'My draft' } });
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    expect(post).toHaveBeenCalledTimes(1);
    await act(async () => {
      fireEvent.keyDown(input, { key: 'Enter' });
      fireEvent.keyDown(input, { key: 'Enter' });
    });
    expect(post).toHaveBeenCalledTimes(2);
    screen.getByText(/too quickly/);
    screen.getByDisplayValue('My draft');
  } finally {
    unmount();
  }
});
