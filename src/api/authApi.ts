import axios from 'axios';

import {
  CurrentUserData,
  LoginRequestData,
  RegisterRequestData,
  ResultCodeEnum,
  User,
  authAPI,
} from 'src/api/api';

import { saveSessionToken } from './sessionToken';

export type LoginParams = LoginRequestData & { rememberMe?: boolean };

export class AuthError extends Error {
  constructor(
    readonly key: string,
    readonly field?: 'email' | 'username' | 'password'
  ) {
    super(key);
  }
}

const registrationError = (messages: unknown) => {
  const message =
    Array.isArray(messages) && typeof messages[0] === 'string'
      ? messages[0].toLowerCase()
      : '';

  // The registration controller can forward a database constraint name.
  // Never display raw database or transport errors in the form.
  if (/duplicate|unique constraint|already|taken/.test(message)) {
    if (message.includes('email')) {
      return new AuthError('register.emailTaken', 'email');
    }
    if (message.includes('username')) {
      return new AuthError('register.usernameTaken', 'username');
    }
  }
  if (message.includes('invalid email')) {
    return new AuthError('validation.email', 'email');
  }
  return new AuthError('register.error');
};

export const authApi = {
  async register(params: RegisterRequestData) {
    const { data } = await authAPI.register(params).catch((error: unknown) => {
      if (axios.isAxiosError(error) && error.response) {
        throw registrationError(error.response.data?.messages);
      }
      throw error;
    });
    if (data.resultCode !== ResultCodeEnum.Success || !data.data?.user) {
      throw registrationError(data.messages);
    }
    return data.data.user;
  },

  async login({ rememberMe = false, ...credentials }: LoginParams) {
    const { data, headers } = await authAPI
      .login(credentials)
      .catch((error: unknown) => {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          throw new AuthError('login.invalidCredentials');
        }
        throw error;
      });
    if (data.resultCode !== ResultCodeEnum.Success) {
      throw new AuthError('login.invalidCredentials');
    }
    const header = headers?.authorization ?? headers?.Authorization;
    const token =
      data.data?.token ||
      (typeof header === 'string' && header.replace(/^Bearer /i, ''));
    if (typeof token !== 'string' || !token.trim()) {
      throw new AuthError('login.error');
    }
    saveSessionToken(token, rememberMe);
  },

  async logout() {
    try {
      await authAPI.logout();
    } catch {
      // The client must still end its session if the server is unreachable.
    }
  },

  async getCurrentUser(): Promise<User & CurrentUserData> {
    const { data } = await authAPI.me();
    const user = data.data;
    if (
      data.resultCode !== ResultCodeEnum.Success ||
      !user?.id ||
      !user.email ||
      !user.login
    ) {
      throw new AuthError('login.error');
    }

    return {
      ...user,
      name: user.login,
      username: user.login,
      photos: { small: null, large: null },
      followed: false,
    };
  },
};
