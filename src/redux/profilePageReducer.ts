import { PayloadAction, createSlice, nanoid } from '@reduxjs/toolkit';

import { ResultCodeEnum } from 'src/api/api';
import { profileApi } from 'src/api/profileApi';
import { queryClient } from 'src/lib/react-query/queryClient';
import { queryKeys } from 'src/lib/react-query/queryKeys';
import { AuthActionsType, authActions } from 'src/redux/authReducer';
import { CommonActionTypes, CommonThunkType } from 'src/redux/redux-store';
import { EditProfileType, ProfileType } from 'src/types';

type ProfileState = {
  profile: ProfileType | null;
  requestId: string | null;
};

const initialState: ProfileState = { profile: null, requestId: null };

const profileSlice = createSlice({
  name: 'profilePage',
  initialState,
  reducers: {
    requested(
      state,
      { payload }: PayloadAction<{ requestId: string; userId: number }>
    ) {
      state.requestId = payload.requestId;
      if (state.profile?.userId !== payload.userId) {
        state.profile = null;
      }
    },
    setUserProfileActionCreator(
      state,
      { payload }: PayloadAction<ProfileType>
    ) {
      state.profile = payload;
      state.requestId = null;
    },
    updateStatusActionCreator(state, { payload }: PayloadAction<string>) {
      if (state.profile) {
        state.profile.status = payload;
        state.requestId = null;
      }
    },
    sendPhotoActionCreator(
      state,
      { payload }: PayloadAction<ProfileType['photos']>
    ) {
      if (state.profile) {
        state.profile.photos = payload;
        state.requestId = null;
      }
    },
  },
});

export const { actions: profileActions, reducer: profilePageReducer } =
  profileSlice;
type ProfileActionsTypes = CommonActionTypes<typeof profileActions>;

export const setUserProfileThunkCreator =
  (userId: number): CommonThunkType<ProfileActionsTypes> =>
  async (dispatch, getState) => {
    const requestId = nanoid();
    dispatch(profileActions.requested({ requestId, userId }));
    // Navigation, logout or a successful edit supersedes an earlier read.
    const current = () => getState().profilePage.requestId === requestId;
    try {
      const profile = await profileApi.getProfile(userId);
      if (current()) {
        dispatch(profileActions.setUserProfileActionCreator(profile));
      }
    } catch (error) {
      if (current()) {
        throw error;
      }
    }
  };

export const editProfileThunkCreator =
  (
    changes: EditProfileType
  ): CommonThunkType<
    ProfileActionsTypes | AuthActionsType,
    ReturnType<typeof profileApi.editProfileInfo>
  > =>
  async (dispatch, getState) => {
    const { userId } = getState().auth;
    if (userId === null) {
      throw new Error('Sign in before editing a profile');
    }

    const result = await profileApi.editProfileInfo(changes);
    const { auth, profilePage } = getState();
    if (
      result.resultCode !== ResultCodeEnum.Success ||
      auth.userId !== userId
    ) {
      return result;
    }

    if (profilePage.profile?.userId === userId) {
      dispatch(
        profileActions.setUserProfileActionCreator({
          ...profilePage.profile,
          ...changes,
        })
      );
    }
    if (auth.login !== changes.fullName) {
      dispatch(
        authActions.setUserDataActionCreator(
          userId,
          auth.email,
          changes.fullName,
          true
        )
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.me });
    }
    return result;
  };

export const updateStatusThunkCreator =
  (status: string): CommonThunkType<ProfileActionsTypes> =>
  async (dispatch, getState) => {
    const { userId } = getState().auth;
    if (userId === null || userId !== getState().profilePage.profile?.userId) {
      throw new Error('Sign in before updating your status');
    }
    const result = await profileApi.updateStatus(status);
    if (result.resultCode !== ResultCodeEnum.Success) {
      throw new Error('Status update failed');
    }
    const { auth, profilePage } = getState();
    if (auth.userId === userId && profilePage.profile?.userId === userId) {
      dispatch(profileActions.updateStatusActionCreator(status));
    }
  };

export const sendPhotoThunkCreator =
  (file: File | null): CommonThunkType<ProfileActionsTypes | AuthActionsType> =>
  async (dispatch, getState) => {
    const { userId } = getState().auth;
    if (userId === null) {
      throw new Error('Sign in before updating a profile photo');
    }

    const photos = await profileApi.sendPhoto(file);
    const { auth, profilePage } = getState();
    if (auth.userId !== userId) {
      return;
    }

    dispatch(authActions.setAvatarActionCreator(photos.small));
    if (profilePage.profile?.userId === userId) {
      dispatch(profileActions.sendPhotoActionCreator(photos));
    }
  };
