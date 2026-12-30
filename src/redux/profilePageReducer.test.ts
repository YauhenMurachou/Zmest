import { api } from 'src/api/api';
import { profileApi } from 'src/api/profileApi';
import { authActions } from 'src/redux/authReducer';
import {
  profileActions,
  sendPhotoThunkCreator,
  setUserProfileThunkCreator,
  updateStatusThunkCreator,
} from 'src/redux/profilePageReducer';
import store from 'src/redux/redux-store';

const file = new File(['image'], 'avatar.png', { type: 'image/png' });
const photos = { small: 'small.webp', large: 'large.webp' };
const initialProfile = {
  userId: 7,
  fullName: 'Test User',
  aboutMe: '',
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
  lookingForAJob: false,
  lookingForAJobDescription: '',
  photos: { small: 'old-small.webp', large: 'old-large.webp' },
};

beforeEach(() => {
  store.dispatch(authActions.setUserDataActionCreator(7, null, null, true));
  store.dispatch(
    authActions.setAvatarActionCreator(initialProfile.photos.small)
  );
  store.dispatch(profileActions.setUserProfileActionCreator(initialProfile));
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('updates the profile and header only after a successful photo change', async () => {
  const request = jest.spyOn(api, 'request').mockResolvedValue({
    data: { resultCode: 0, data: { photos } },
  });
  await store.dispatch(sendPhotoThunkCreator(file));
  const [upload] = request.mock.calls[0];
  expect(upload).toMatchObject({ method: 'PUT', url: '/profile/photo' });
  expect(upload.data instanceof FormData && upload.data.get('image')).toBe(
    file
  );
  expect(store.getState().profilePage.profile?.photos).toEqual(photos);
  expect(store.getState().auth.ownerAvatar).toBe(photos.small);

  const cleared = { small: null, large: null };
  request.mockResolvedValue({
    data: { resultCode: 0, data: { photos: cleared } },
  });
  await store.dispatch(sendPhotoThunkCreator(null));
  expect(request).toHaveBeenLastCalledWith(
    expect.objectContaining({ method: 'DELETE', url: '/profile/photo' })
  );
  expect(store.getState().profilePage.profile?.photos).toEqual(cleared);
  expect(store.getState().auth.ownerAvatar).toBeNull();
});

test('keeps the existing avatar if a 200 response contains no photos', async () => {
  jest.spyOn(api, 'request').mockResolvedValue({
    data: { resultCode: 0, data: {} },
  });
  await expect(store.dispatch(sendPhotoThunkCreator(file))).rejects.toThrow();
  expect(store.getState().profilePage.profile).toEqual(initialProfile);
  expect(store.getState().auth.ownerAvatar).toBe(initialProfile.photos.small);
});

test('an upload finishing after navigation leaves the other profile intact', async () => {
  jest.spyOn(api, 'request').mockResolvedValue({
    data: { resultCode: 0, data: { photos } },
  });
  const pending = store.dispatch(sendPhotoThunkCreator(file));
  const otherProfile = { ...initialProfile, userId: 8, photos: null };
  store.dispatch(profileActions.setUserProfileActionCreator(otherProfile));
  await pending;
  expect(store.getState().profilePage.profile).toEqual(otherProfile);
  expect(store.getState().auth.ownerAvatar).toBe(photos.small);
});

test('out-of-order responses cannot replace a newer profile or its status', async () => {
  const other = { ...initialProfile, userId: 8, status: 'Away' };
  const latest = { ...initialProfile, userId: 9, status: 'Available' };
  let resolveFirst: (value: typeof other) => void = () => undefined;
  const first = new Promise<typeof other>((resolve) => {
    resolveFirst = resolve;
  });
  jest
    .spyOn(profileApi, 'getProfile')
    .mockReturnValueOnce(first)
    .mockResolvedValueOnce(latest);
  const pending = store.dispatch(setUserProfileThunkCreator(8));
  expect(store.getState().profilePage.profile).toBeNull();
  await store.dispatch(setUserProfileThunkCreator(9));
  resolveFirst(other);
  await pending;
  expect(store.getState().profilePage.profile).toEqual(latest);
});

test('a pending refresh cannot overwrite a status saved on the same profile', async () => {
  let finish: (value: typeof initialProfile) => void = () => undefined;
  const snapshot = new Promise<typeof initialProfile>((resolve) => {
    finish = resolve;
  });
  jest.spyOn(profileApi, 'getProfile').mockReturnValueOnce(snapshot);
  jest.spyOn(profileApi, 'updateStatus').mockResolvedValue({
    resultCode: 0,
    messages: [],
    data: {},
  });
  const pending = store.dispatch(setUserProfileThunkCreator(7));
  await store.dispatch(updateStatusThunkCreator('Busy'));
  finish(initialProfile);
  await pending;
  expect(store.getState().profilePage.profile?.status).toBe('Busy');
});

test('a late read cannot repopulate the profile after logout', async () => {
  jest.spyOn(profileApi, 'getProfile').mockResolvedValue(initialProfile);
  const pending = store.dispatch(setUserProfileThunkCreator(7));
  store.dispatch(authActions.endSession());
  await pending;
  expect(store.getState().profilePage.profile).toBeNull();
});

test('the HTTP adapter receives the original multipart photo', async () => {
  const original = api.defaults.adapter;
  let body: unknown;
  api.defaults.adapter = async (config) => {
    body = config.data;
    return {
      data: { resultCode: 0, data: { photos } },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  };
  try {
    await profileApi.sendPhoto(file);
    expect(body instanceof FormData && body.get('image')).toBe(file);
  } finally {
    api.defaults.adapter = original;
  }
});
