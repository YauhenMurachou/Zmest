import { PayloadAction, createSlice, nanoid } from '@reduxjs/toolkit';

import { ResultCodeEnum } from 'src/api/api';
import { usersApi } from 'src/api/usersApi';
import { UserType } from 'src/types';
import { calculatePagesCount } from 'src/utils/users';

import { CommonActionTypes, CommonThunkType, RootState } from './redux-store';

export const usersPageSize = 12;
type DirectoryQuery = { page: number; term: string; friends: boolean };
type UsersState = {
  users: UserType[];
  totalUsersCount: number;
  query: DirectoryQuery | null;
  requestId: string | null;
  status: 'idle' | 'loading' | 'ready' | 'error';
  followingInProgressUsers: number[];
};

const initialState: UsersState = {
  users: [],
  totalUsersCount: 0,
  query: null,
  requestId: null,
  status: 'idle',
  followingInProgressUsers: [],
};

const usersSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {
    directoryClosed(state) {
      return {
        ...initialState,
        followingInProgressUsers: state.followingInProgressUsers,
      };
    },
    requested(
      state,
      { payload }: PayloadAction<{ query: DirectoryQuery; requestId: string }>
    ) {
      state.query = payload.query;
      state.requestId = payload.requestId;
      state.status = 'loading';
    },
    received(
      state,
      { payload }: PayloadAction<{ items: UserType[]; totalCount: number }>
    ) {
      state.users = payload.items;
      state.totalUsersCount = payload.totalCount;
      state.status = 'ready';
    },
    failed(state) {
      state.status = 'error';
    },
    followStarted(state, { payload }: PayloadAction<number>) {
      state.followingInProgressUsers.push(payload);
    },
    followChanged(
      state,
      { payload }: PayloadAction<{ userId: number; followed: boolean }>
    ) {
      const user = state.users.find((item) => item.id === payload.userId);
      if (user) {
        user.followed = payload.followed;
      }
    },
    followFinished(state, { payload }: PayloadAction<number>) {
      state.followingInProgressUsers = state.followingInProgressUsers.filter(
        (id) => id !== payload
      );
    },
  },
});

const { actions } = usersSlice;
export const { directoryClosed } = actions;
type UserActionsType = CommonActionTypes<typeof actions>;

export const getUsersThunkCreator =
  (query: DirectoryQuery): CommonThunkType<UserActionsType> =>
  async (dispatch, getState) => {
    const requestId = nanoid();
    dispatch(actions.requested({ query, requestId }));
    try {
      const result = await usersApi.getUsers(
        query.page,
        usersPageSize,
        query.term,
        query.friends
      );
      if (getState().users.requestId !== requestId) {
        return;
      }
      if (result.error) {
        dispatch(actions.failed());
        return;
      }
      // A filtered last page can disappear after someone is unfollowed.
      const lastPage = Math.max(
        1,
        calculatePagesCount(result.totalCount, usersPageSize)
      );
      if (query.page > lastPage) {
        await dispatch(getUsersThunkCreator({ ...query, page: lastPage }));
        return;
      }
      dispatch(actions.received(result));
    } catch {
      if (getState().users.requestId === requestId) {
        dispatch(actions.failed());
      }
    }
  };

export const canChangeFollowStatus = (state: RootState, userId: number) =>
  state.auth.userId !== null && state.auth.userId !== userId;

const changeFollowStatus =
  (
    userId: number,
    followed: boolean
  ): CommonThunkType<UserActionsType, Promise<boolean>> =>
  async (dispatch, getState) => {
    const state = getState();
    if (
      !canChangeFollowStatus(state, userId) ||
      state.users.followingInProgressUsers.includes(userId)
    ) {
      return false;
    }

    dispatch(actions.followStarted(userId));
    try {
      const data = followed
        ? await usersApi.followUsers(userId)
        : await usersApi.unFollowUsers(userId);
      if (
        data.resultCode !== ResultCodeEnum.Success ||
        getState().auth.userId !== state.auth.userId
      ) {
        return false;
      }
      dispatch(actions.followChanged({ userId, followed }));
      const { query, status } = getState().users;
      if (query && (query.friends || status === 'loading')) {
        dispatch(getUsersThunkCreator(query));
      }
      return true;
    } catch {
      return false;
    } finally {
      if (getState().auth.userId === state.auth.userId) {
        dispatch(actions.followFinished(userId));
      }
    }
  };

export const unfollowUsersThunkCreator = (userId: number) =>
  changeFollowStatus(userId, false);
export const followUsersThunkCreator = (userId: number) =>
  changeFollowStatus(userId, true);

export default usersSlice.reducer;
