import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, screen } from '@testing-library/react';
import { Root, createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { MemoryRouter, Route } from 'react-router-dom';

import { postsApi } from 'src/api/postsApi';
import { profileApi } from 'src/api/profileApi';
import i18n from 'src/i18n';
import { authActions } from 'src/redux/authReducer';
import store from 'src/redux/redux-store';

import ProfileContainer from './ProfileContainer';

const profile = {
  userId: 7,
  fullName: 'Alex',
  status: 'Available',
  aboutMe: '',
  lookingForAJob: false,
  lookingForAJobDescription: '',
  contacts: {
    facebook: null,
    github: null,
    instagram: null,
    mainLink: null,
    twitter: null,
    vk: null,
    website: null,
    youtube: null,
  },
  photos: { small: null, large: null },
};

let root: Root;
let container: HTMLDivElement;
let client: QueryClient;

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  await i18n.changeLanguage('en');
  store.dispatch(authActions.setUserDataActionCreator(7, null, 'Alex', true));
  client = new QueryClient({
    defaultOptions: { mutations: { retry: 1, retryDelay: 0 } },
  });
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  jest.spyOn(postsApi, 'getPostsByAuthor').mockResolvedValue({ posts: [] });
  jest.spyOn(profileApi, 'getProfile').mockResolvedValue(profile);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  client.clear();
  store.dispatch(authActions.endSession());
  jest.restoreAllMocks();
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
});

const mount = async () => {
  await act(async () => {
    root.render(
      <Provider store={store}>
        <QueryClientProvider client={client}>
          <MemoryRouter initialEntries={['/Profile/7']}>
            <Route path="/Profile/:userId" component={ProfileContainer} />
          </MemoryRouter>
        </QueryClientProvider>
      </Provider>
    );
  });
};

test('a failed profile read offers a retry and the status draft survives a failed save', async () => {
  jest
    .spyOn(profileApi, 'getProfile')
    .mockRejectedValueOnce(new Error('Offline'));
  const update = jest
    .spyOn(profileApi, 'updateStatus')
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValue({ resultCode: 0, messages: [], data: {} });
  await mount();
  screen.getByText(/load this profile/);
  await act(async () => {
    fireEvent.click(screen.getByText('Retry'));
  });
  screen.getByText('Available');
  fireEvent.click(screen.getByLabelText('Edit status'));
  const input = screen.getByLabelText('Status');
  fireEvent.change(input, { target: { value: 'Busy' } });
  const save = async () =>
    act(async () => {
      fireEvent.keyDown(input, { key: 'Enter' });
      fireEvent.blur(input);
    });
  await save();
  expect(update).toHaveBeenCalledTimes(1);
  screen.getByDisplayValue('Busy');
  screen.getByText(/save your changes/);
  await save();
  screen.getByText('Busy');
  expect(update).toHaveBeenCalledTimes(2);
});

test('a failed publish keeps both fields and never silently resends the post', async () => {
  const create = jest
    .spyOn(postsApi, 'createPost')
    .mockRejectedValue(new Error('Offline'));
  await mount();
  fireEvent.change(screen.getByLabelText('Title'), {
    target: { value: 'News' },
  });
  fireEvent.change(screen.getByLabelText('Content'), {
    target: { value: 'A draft' },
  });
  await act(async () => {
    fireEvent.click(screen.getByText('Publish'));
  });
  await screen.findByText(/save this post/);
  expect(create).toHaveBeenCalledTimes(1);
  screen.getByDisplayValue('News');
  screen.getByDisplayValue('A draft');
});
