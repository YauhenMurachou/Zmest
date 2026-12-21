import { api } from 'src/api/api';
import { authActions } from 'src/redux/authReducer';
import {
  profileActions,
  sendPhotoThunkCreator,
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
