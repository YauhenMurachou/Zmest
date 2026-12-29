import { act, fireEvent, screen, within } from '@testing-library/react';
import { Root, createRoot } from 'react-dom/client';
import { Provider, useSelector } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';

import { NewMessagesCount, api } from 'src/api/api';
import { dialogsApi } from 'src/api/dialogsApi';
import { useMessageNotifications } from 'src/hooks/useMessageNotifications';
import i18n from 'src/i18n';
import * as sounds from 'src/notifications/sounds';
import { authActions } from 'src/redux/authReducer';
import { allDialogsGet, getMessagesListAction } from 'src/redux/dialogsReducer';
import store, { RootState } from 'src/redux/redux-store';

import Navbar from './Navbar';

const counts = [
  { userId: 2, newMessages: 3 },
  { userId: 4, newMessages: 9 },
];
const dialogs = counts.map((item) => ({
  ...item,
  id: item.userId + 10,
  userName: 'Alex',
  photos: { small: null, large: null },
}));
let root: Root;
let container: HTMLDivElement;

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  await i18n.changeLanguage('en');
  store.dispatch(authActions.setUserDataActionCreator(7, null, 'Pat', true));
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  store.dispatch(authActions.endSession());
  localStorage.clear();
  jest.restoreAllMocks();
  jest.useRealTimers();
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
});

const Session = () => {
  const userId = useSelector((state: RootState) => state.auth.userId);
  useMessageNotifications(userId);
  return null;
};

const mount = async (path: string, onClose?: () => void) => {
  await act(async () => {
    root.render(
      <Provider store={store}>
        <MemoryRouter initialEntries={[path]}>
          {!onClose && <Session />}
          <Navbar onClose={onClose} />
        </MemoryRouter>
      </Provider>
    );
  });
};

test('links to the signed-in profile and the supported sections', async () => {
  jest.spyOn(dialogsApi, 'getNewMessagesCount').mockResolvedValue([]);
  await mount('/Profile/7');
  const navigation = screen.getByRole('navigation');
  const links = within(navigation).getAllByRole('link');
  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    '/Profile/7',
    '/Dialogs',
    '/Settings',
    '/Users',
    '/Chat',
  ]);
  expect(screen.getByRole('link', { name: 'Dialogs' }).textContent).toBe(
    'Dialogs'
  );
});

test('the drawer totals messages before the inbox opens and keeps the link accessible', async () => {
  const get = jest.spyOn(api, 'get').mockResolvedValue({
    data: { resultCode: 0, data: { items: counts } },
  });
  const close = jest.fn();
  await mount('/Users', close);
  expect(get).toHaveBeenCalledTimes(1);
  expect(get).toHaveBeenCalledWith('/dialogs/messages/new/count');
  const link = screen.getByRole('link', {
    name: /Dialogs.*Unread messages – 12/,
  });
  within(link).getByText('12');
  await act(async () => {
    await i18n.changeLanguage('by');
  });
  within(link).getByLabelText('Непрачытаных паведамленняў – 12');
  fireEvent.click(link);
  expect(close).toHaveBeenCalledTimes(1);
});

test('opening the drawer refreshes existing and new conversations on the dialogs page', async () => {
  store.dispatch(allDialogsGet(dialogs));
  jest.spyOn(dialogsApi, 'getNewMessagesCount').mockResolvedValue([
    { userId: 2, newMessages: 4 },
    { userId: 6, newMessages: 1 },
  ]);
  await mount('/Dialogs', jest.fn());
  screen.getByText('5');
  expect(
    store.getState().dialogs.dialogs.map((dialog) => dialog.newMessages)
  ).toEqual([4, 0]);
});

test('reading a thread clears only its count and a late poll cannot restore it', async () => {
  jest.useFakeTimers();
  let finish: (items: NewMessagesCount[]) => void = () => undefined;
  const pending = new Promise<NewMessagesCount[]>((resolve) => {
    finish = resolve;
  });
  const refresh = jest
    .spyOn(dialogsApi, 'getNewMessagesCount')
    .mockReturnValue(pending);
  jest
    .spyOn(dialogsApi, 'getMessagesList')
    .mockResolvedValue({ items: [], totalCount: 0 });
  store.dispatch(allDialogsGet(dialogs));
  await mount('/Dialogs/2');
  screen.getByText('12');
  expect(refresh).not.toHaveBeenCalled();
  act(() => jest.advanceTimersByTime(30_000));
  expect(refresh).toHaveBeenCalledTimes(1);
  await act(async () => {
    store.dispatch(getMessagesListAction({ userId: 2, page: 1 }));
  });
  screen.getByText('9');
  await act(async () => finish(counts));
  screen.getByText('9');
  await act(async () => {
    store.dispatch(getMessagesListAction({ userId: 4, page: 1 }));
  });
  screen.getByRole('link', { name: 'Dialogs' });
});

test('refresh failures preserve the total and logout stops refreshes', async () => {
  jest.useFakeTimers();
  const refresh = jest
    .spyOn(dialogsApi, 'getNewMessagesCount')
    .mockResolvedValueOnce(counts)
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValue([]);
  await mount('/Settings');
  screen.getByText('12');
  await act(async () => {
    jest.advanceTimersByTime(30_000);
  });
  screen.getByText('12');
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  screen.getByRole('link', { name: 'Dialogs' });
  act(() => {
    store.dispatch(authActions.endSession());
  });
  act(() => jest.advanceTimersByTime(30_000));
  expect(refresh).toHaveBeenCalledTimes(3);
});

test('the Friends address highlights the single People link', async () => {
  jest.spyOn(dialogsApi, 'getNewMessagesCount').mockResolvedValue([]);
  await mount('/Friends');
  expect(
    screen.getByRole('link', { name: 'People' }).getAttribute('aria-current')
  ).toBe('page');
  expect(screen.queryByRole('link', { name: 'Friends' })).toBeNull();
});

test('private alerts keep working with the drawer closed, even when the tab is hidden', async () => {
  jest.useFakeTimers();
  jest.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  const play = jest.spyOn(sounds, 'playSound').mockResolvedValue(true);
  const poll = jest
    .spyOn(dialogsApi, 'getNewMessagesCount')
    .mockResolvedValueOnce(counts)
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValue([{ userId: 2, newMessages: 4 }]);
  await act(async () => {
    root.render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/Settings']}>
          <Session />
        </MemoryRouter>
      </Provider>
    );
  });
  expect(play).not.toHaveBeenCalled();
  for (let i = 0; i < 3; i++) {
    await act(async () => {
      jest.advanceTimersByTime(30_000);
    });
  }
  expect(poll).toHaveBeenCalledTimes(4);
  expect(play).toHaveBeenCalledTimes(1);
  expect(play).toHaveBeenCalledWith('dialogs');
});
