import axios from 'axios';

import { AuthError, authApi } from 'src/api/authApi';
import { profileApi } from 'src/api/profileApi';
import { clearSessionToken, getSessionToken } from 'src/api/sessionToken';
import { queryClient } from 'src/lib/react-query/queryClient';
import { queryKeys } from 'src/lib/react-query/queryKeys';
import { CommonActionTypes, CommonThunkType } from 'src/redux/redux-store';

const SET_USER_DATA = 'SET_USER_DATA';
const SET_OWNER_AVATAR = 'SET_OWNER_AVATAR';
export const SESSION_ENDED = 'auth/sessionEnded';

type AuthInitialStateType = {
  isAuth: boolean | null;
  userId: number | null;
  email: string | null;
  login: string | null;
  ownerAvatar?: string | null;
};

const initialState: AuthInitialStateType = {
  isAuth: null,
  userId: null,
  email: null,
  login: null,
};

export const authActions = {
  endSession: () => ({ type: SESSION_ENDED } as const),
  setUserDataActionCreator: (
    userId: number | null,
    email: string | null,
    login: string | null,
    isAuth: boolean | null
  ) =>
    ({
      type: SET_USER_DATA,
      data: { userId, email, login, isAuth },
    } as const),
  setAvatarActionCreator: (ownerAvatar: string | null) =>
    ({
      type: SET_OWNER_AVATAR,
      data: { ownerAvatar },
    } as const),
};

export type AuthActionsType = CommonActionTypes<typeof authActions>;

export const authReducer = (
  state = initialState,
  action: AuthActionsType
): AuthInitialStateType => {
  switch (action.type) {
    case SESSION_ENDED:
      return { ...initialState, isAuth: false };
    case SET_USER_DATA:
      return {
        ...action.data,
        ownerAvatar:
          state.userId === action.data.userId ? state.ownerAvatar : null,
      };
    case SET_OWNER_AVATAR:
      return { ...state, ...action.data };
    default:
      return state;
  }
};

export const clearSession =
  (client = queryClient): CommonThunkType<AuthActionsType, void> =>
  (dispatch) => {
    clearSessionToken();
    client.removeQueries();
    dispatch(authActions.endSession());
  };

export const setUserDataThunkCreator =
  (client = queryClient): CommonThunkType<AuthActionsType, Promise<boolean>> =>
  async (dispatch, getState) => {
    const token = getSessionToken();
    if (!token) {
      dispatch(clearSession(client));
      return false;
    }

    try {
      // Populate the same cache entry used by useAuth before opening the profile.
      const { id, email, login } = await client.fetchQuery({
        queryKey: queryKeys.auth.me,
        queryFn: authApi.getCurrentUser,
        staleTime: 0,
        networkMode: 'always',
        retry: false,
      });
      if (token !== getSessionToken()) {
        return false;
      }
      dispatch(authActions.setUserDataActionCreator(id, email, login, true));

      void profileApi
        .getProfile(id)
        .then((profile) => {
          if (getState().auth.userId === id) {
            dispatch(authActions.setAvatarActionCreator(profile.photos.small));
          }
        })
        .catch(() => {
          // The header can fall back to initials when the photo is unavailable.
        });
      return true;
    } catch (error) {
      if (token !== getSessionToken()) {
        return false;
      }
      const status = axios.isAxiosError(error) && error.response?.status;
      if (
        error instanceof AuthError ||
        status === 401 ||
        status === 403 ||
        status === 404
      ) {
        dispatch(clearSession(client));
        return false;
      }
      // A temporary outage should not discard a remembered session on refresh.
      throw error;
    }
  };

export const logoutDataThunkCreator =
  (client = queryClient): CommonThunkType<AuthActionsType> =>
  async (dispatch) => {
    const token = getSessionToken();
    await authApi.logout();
    if (token === getSessionToken()) {
      dispatch(clearSession(client));
    }
  };
