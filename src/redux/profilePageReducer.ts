import { ResultCodeEnum } from 'src/api/api';
import { profileApi } from 'src/api/profileApi';
import { queryClient } from 'src/lib/react-query/queryClient';
import { queryKeys } from 'src/lib/react-query/queryKeys';
import { AuthActionsType, authActions } from 'src/redux/authReducer';
import { CommonActionTypes, CommonThunkType } from 'src/redux/redux-store';
import { EditProfileType, ProfileType } from 'src/types';

const ADD_POST = 'ADD_POST';
const SET_USER_PROFILE = 'SET_USER_PROFILE';
const GET_STATUS = 'GET_STATUS';
const UPDATE_STATUS = 'UPDATE_STATUS';
const SEND_PHOTO = 'SEND_PHOTO';
const UPDATE_LIKES = 'UPDATE_LIKES';

type Post = {
  message: string;
  id: number;
  likesCount: number;
  isLike?: boolean;
};

export type InitialStateProfileType = {
  postsData: Post[];
  profile: ProfileType | null;
  status: string;
};

const initialState: InitialStateProfileType = {
  postsData: [
    { message: 'Привет, как дела?', id: 1, likesCount: 0 },
    { message: 'Hi! How are you?', id: 2, likesCount: 0 },
    { message: 'Прывітанне, як твае справы?', id: 3, likesCount: 0 },
  ],
  profile: null,
  status: '',
};

export const profileActions = {
  addPostActionCreator: (newPost: string) =>
    ({ type: ADD_POST, newPost } as const),

  setUserProfileActionCreator: (profile: ProfileType) =>
    ({ type: SET_USER_PROFILE, profile } as const),

  getStatusActionCreator: (status: string) =>
    ({ type: GET_STATUS, status } as const),

  updateStatusActionCreator: (status: string) =>
    ({ type: UPDATE_STATUS, status } as const),

  sendPhotoActionCreator: (photos: ProfileType['photos']) =>
    ({ type: SEND_PHOTO, photos } as const),

  updateLikesActionCreator: (post: Post) =>
    ({ type: UPDATE_LIKES, post } as const),
};

export type ProfileActionsTypes = CommonActionTypes<typeof profileActions>;

export const profilePageReducer = (
  state = initialState,
  action: ProfileActionsTypes
): InitialStateProfileType => {
  switch (action.type) {
    case ADD_POST: {
      const newPost = {
        message: action.newPost,
        id: 5,
        likesCount: 0,
      };

      const stateCopy = { ...state };
      stateCopy.postsData = [...state.postsData];
      stateCopy.postsData.push(newPost);
      return stateCopy;
    }

    case SET_USER_PROFILE: {
      return { ...state, profile: action.profile };
    }

    case GET_STATUS: {
      return { ...state, status: action.status };
    }

    case UPDATE_STATUS: {
      return { ...state, status: action.status };
    }

    case UPDATE_LIKES: {
      const postsDataCopy = [...state.postsData];
      const updatedIndex = postsDataCopy.findIndex(
        (post) => post.id === action.post.id
      );
      postsDataCopy[updatedIndex] = action.post;
      return {
        ...state,
        postsData: postsDataCopy,
      };
    }

    case SEND_PHOTO: {
      if (!state.profile) {
        return state;
      }
      return {
        ...state,
        profile: { ...state.profile, photos: action.photos },
      };
    }

    default:
      return state;
  }
};

export const setUserProfileThunkCreator =
  (userId: number): CommonThunkType<ProfileActionsTypes> =>
  async (dispatch) => {
    const profile = await profileApi.getProfile(userId);
    dispatch(profileActions.setUserProfileActionCreator(profile));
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
    if (result.resultCode !== ResultCodeEnum.Success || auth.userId !== userId) {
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

export const getStatusThunkCreator =
  (userId: number): CommonThunkType<ProfileActionsTypes, void> =>
  (dispatch) => {
    profileApi.getStatus(userId).then((data) => {
      dispatch(profileActions.getStatusActionCreator(data));
    });
  };

export const updateStatusThunkCreator =
  (status: string): CommonThunkType<ProfileActionsTypes, void> =>
  (dispatch) => {
    profileApi.updateStatus(status).then((data) => {
      if (data.resultCode === 0) {
        dispatch(profileActions.updateStatusActionCreator(status));
      }
    });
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
