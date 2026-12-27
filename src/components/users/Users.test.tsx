import { act, fireEvent, screen } from '@testing-library/react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';

import { ResultCodeEnum } from 'src/api/api';
import { usersApi } from 'src/api/usersApi';
import i18n from 'src/i18n';
import { authActions } from 'src/redux/authReducer';
import store from 'src/redux/redux-store';
import {
  followUsersThunkCreator,
  unfollowUsersThunkCreator,
} from 'src/redux/usersReducer';

import UsersContainer from './UsersContainer';

jest.mock(
  'src/components/common/molecules/dialogModalWrapper/DialogModalWrapper',
  () => () => null
);

const me = {
  id: 7,
  name: 'Ada',
  photos: { small: null, large: null },
  followed: false,
};
const other = { ...me, id: 8, name: 'Alex' };
const success = { resultCode: ResultCodeEnum.Success, data: {}, messages: [] };

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  await i18n.changeLanguage('en');
  store.dispatch(
    authActions.setUserDataActionCreator(me.id, null, me.name, true)
  );
  jest.spyOn(usersApi, 'followUsers').mockResolvedValue(success);
  jest.spyOn(usersApi, 'unFollowUsers').mockResolvedValue(success);
});

afterEach(() => {
  store.dispatch(authActions.endSession());
  jest.restoreAllMocks();
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
});

test.each([false, true])(
  'only other users have follow controls when my followed flag is %s',
  async (followed) => {
    jest.spyOn(usersApi, 'getUsers').mockResolvedValue({
      items: [{ ...me, followed }, other],
      totalCount: 2,
      error: null,
    });
    const container = document.body.appendChild(document.createElement('div'));
    const root = createRoot(container);
    try {
      await act(async () => {
        root.render(
          <Provider store={store}>
            <MemoryRouter>
              <UsersContainer />
            </MemoryRouter>
          </Provider>
        );
      });

      screen.getByRole('link', { name: me.name });
      expect(
        screen.getAllByRole('button', { name: /^(un)?follow$/i })
      ).toHaveLength(1);
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Follow' }));
      });
      expect(usersApi.followUsers).toHaveBeenCalledWith(other.id);
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Unfollow' }));
      });
      expect(usersApi.unFollowUsers).toHaveBeenCalledWith(other.id);
      screen.getByRole('button', { name: 'Follow' });
    } finally {
      act(() => root.unmount());
      container.remove();
    }
  }
);

test('direct follow actions for my own account never reach the API', async () => {
  await store.dispatch(followUsersThunkCreator(me.id));
  await store.dispatch(unfollowUsersThunkCreator(me.id));
  expect(usersApi.followUsers).not.toHaveBeenCalled();
  expect(usersApi.unFollowUsers).not.toHaveBeenCalled();
});
