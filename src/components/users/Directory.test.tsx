import { act, fireEvent, screen, within } from '@testing-library/react';
import { Root, createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';

import { ResultCodeEnum, UsersResponse } from 'src/api/api';
import { dialogsApi } from 'src/api/dialogsApi';
import { usersApi } from 'src/api/usersApi';
import i18n from 'src/i18n';
import { authActions } from 'src/redux/authReducer';
import store from 'src/redux/redux-store';
import { followUsersThunkCreator, usersPageSize } from 'src/redux/usersReducer';

import UsersContainer from './UsersContainer';

const person = {
  id: 8,
  name: 'Sasha',
  photos: { small: null, large: null },
  followed: false,
};
const friend = { ...person, followed: true };
const single = { items: [friend], totalCount: 1, error: null };
const empty = { items: [], totalCount: 0, error: null };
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
  jest.restoreAllMocks();
  jest.useRealTimers();
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
});

const mount = async (path = '/Users') => {
  await act(async () => {
    root.render(
      <Provider store={store}>
        <MemoryRouter initialEntries={[path]}>
          <UsersContainer />
        </MemoryRouter>
      </Provider>
    );
  });
};

const click = async (name: string, role = 'button') => {
  await act(async () => {
    fireEvent.click(screen.getByRole(role, { name }));
  });
};

test('one initial load, then search and page within the selected tab', async () => {
  jest.useFakeTimers();
  const read = jest
    .spyOn(usersApi, 'getUsers')
    .mockResolvedValue({ ...single, totalCount: usersPageSize + 1 });
  await mount();
  expect(read).toHaveBeenCalledTimes(1);
  const input = screen.getByRole('searchbox');
  fireEvent.change(input, { target: { value: '  Lee & Kim  ' } });
  await act(async () => {
    jest.advanceTimersByTime(250);
  });
  expect(read).toHaveBeenLastCalledWith(1, usersPageSize, 'Lee & Kim', false);
  expect(screen.getByRole('searchbox')).toBe(input);
  await click('Next page');
  expect(read).toHaveBeenLastCalledWith(2, usersPageSize, 'Lee & Kim', false);
  await click('Friends', 'tab');
  expect(read).toHaveBeenLastCalledWith(1, usersPageSize, 'Lee & Kim', true);
  await click('Next page');
  expect(read).toHaveBeenLastCalledWith(2, usersPageSize, 'Lee & Kim', true);
  await click('Clear search');
  await act(async () => {
    jest.advanceTimersByTime(250);
  });
  expect(read).toHaveBeenLastCalledWith(1, usersPageSize, '', true);
});

test('a late response cannot overwrite a newer tab, and a failed list can be retried', async () => {
  let finish: (value: UsersResponse) => void = () => undefined;
  const late = new Promise<UsersResponse>((resolve) => {
    finish = resolve;
  });
  jest
    .spyOn(usersApi, 'getUsers')
    .mockReturnValueOnce(late)
    .mockRejectedValueOnce(new Error())
    .mockResolvedValue(empty);
  await mount();
  await click('Friends', 'tab');
  screen.getByRole('alert');
  await click('Retry');
  await act(async () => finish(single));
  expect(screen.queryByText(person.name)).toBeNull();
  expect(
    screen.getByRole('link', { name: 'Find friends' }).getAttribute('href')
  ).toBe('/Users');
});

test('pending follows block duplicates, release on failure and only enable messaging on success', async () => {
  jest
    .spyOn(usersApi, 'getUsers')
    .mockResolvedValue({ ...single, items: [person] });
  let finish: () => void = () => undefined;
  const pending = new Promise<never>((_, reject) => {
    finish = () => reject(new Error());
  });
  const follow = jest
    .spyOn(usersApi, 'followUsers')
    .mockReturnValueOnce(pending)
    .mockResolvedValueOnce({
      data: {},
      resultCode: ResultCodeEnum.Error,
      messages: [],
    })
    .mockResolvedValueOnce({
      data: {},
      resultCode: ResultCodeEnum.Success,
      messages: [],
    });
  await mount();
  await click('Follow');
  expect(
    screen.getByRole('button', { name: 'Follow' }).hasAttribute('disabled')
  ).toBe(true);
  await store.dispatch(followUsersThunkCreator(person.id));
  expect(follow).toHaveBeenCalledTimes(1);
  await act(async () => finish());
  screen.getByRole('alert');
  await click('Follow');
  expect(screen.queryByRole('button', { name: 'Message' })).toBeNull();
  await click('Follow');
  screen.getByRole('button', { name: 'Message' });
  expect(screen.queryByRole('alert')).toBeNull();
});

test('unfollowing the last person on a page goes back to the last available friends page', async () => {
  const read = jest
    .spyOn(usersApi, 'getUsers')
    .mockResolvedValueOnce({ ...single, totalCount: usersPageSize + 1 })
    .mockResolvedValueOnce({ ...single, totalCount: usersPageSize + 1 })
    .mockResolvedValueOnce({ ...empty, totalCount: usersPageSize })
    .mockResolvedValueOnce({
      items: [{ ...friend, id: 9, name: 'Lee' }],
      totalCount: usersPageSize,
      error: null,
    });
  jest
    .spyOn(usersApi, 'unFollowUsers')
    .mockResolvedValue({
      resultCode: ResultCodeEnum.Success,
      data: {},
      messages: [],
    });
  await mount('/Friends');
  expect(
    screen.getByRole('tab', { name: 'Friends' }).getAttribute('aria-selected')
  ).toBe('true');
  await click('Next page');
  await click('Unfollow');
  expect(read).toHaveBeenLastCalledWith(1, usersPageSize, '', true);
  screen.getByText('Lee');
  expect(screen.queryByText(person.name)).toBeNull();
  expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();
});

test('a failed send keeps the draft, a successful retry links to the correct recipient, and the toast closes', async () => {
  jest.spyOn(usersApi, 'getUsers').mockResolvedValue(single);
  jest.spyOn(dialogsApi, 'getAllDialogs').mockResolvedValue([]);
  const send = jest
    .spyOn(dialogsApi, 'sendMessage')
    .mockRejectedValueOnce(new Error())
    .mockResolvedValue({
      id: 45,
      body: 'Hello',
      senderId: 7,
      recipientId: person.id,
      addedAt: '2026-03-20T14:00:00Z',
      viewed: false,
    });
  await mount();
  await click('Message');
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Hello' } });
  await click('send');
  screen.getByRole('alert');
  screen.getByDisplayValue('Hello');
  expect(screen.queryByText('Open conversation')).toBeNull();
  await click('send');
  expect(send).toHaveBeenLastCalledWith(person.id, 'Hello');
  const notice = screen.getByRole('status');
  expect(notice.textContent).toBe('Message sent to Sasha');
  expect(within(notice).getByRole('link').getAttribute('href')).toBe(
    '/Profile/8'
  );
  expect(
    screen.getByRole('link', { name: 'Open conversation' }).getAttribute('href')
  ).toBe('/Dialogs/8');
  await click('Close');
  expect(screen.queryByRole('status')).toBeNull();
});
