import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';

import { AuthError, authApi } from 'src/api/authApi';
import { clearSessionToken, getSessionToken } from 'src/api/sessionToken';
import { queryKeys } from 'src/lib/react-query/queryKeys';
import {
  logoutDataThunkCreator,
  setUserDataThunkCreator,
} from 'src/redux/authReducer';
import { AppDispatch } from 'src/redux/redux-store';

export const useAuth = () =>
  useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: authApi.getCurrentUser,
    retry: false,
    enabled: Boolean(getSessionToken()),
  });

// Credentials must not be replayed automatically or retained in an inactive mutation.
const authMutationOptions = {
  retry: false,
  gcTime: 0,
  networkMode: 'always',
} as const;

export const useRegister = () =>
  useMutation({
    ...authMutationOptions,
    mutationFn: authApi.register,
  });

export const useLogin = () => {
  const client = useQueryClient();
  const dispatch = useDispatch<AppDispatch>();

  return useMutation({
    ...authMutationOptions,
    mutationFn: authApi.login,
    onSuccess: async () => {
      try {
        const authenticated = await dispatch(setUserDataThunkCreator(client));
        if (!authenticated) {
          throw new AuthError('login.error');
        }
      } catch (error) {
        clearSessionToken();
        throw error;
      }
    },
  });
};

export const useLogout = () => {
  const client = useQueryClient();
  const dispatch = useDispatch<AppDispatch>();

  return useMutation({
    ...authMutationOptions,
    mutationFn: () => dispatch(logoutDataThunkCreator(client)),
  });
};
