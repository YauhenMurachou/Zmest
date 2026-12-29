import axios, { AxiosError } from 'axios';

import { getSessionToken } from './sessionToken';

// Backend API base URL
// In development, use relative path to leverage proxy (avoids CORS)
// In production, use full URL
const BACKEND_URL =
  process.env.NODE_ENV === 'development'
    ? '' // Use relative path in development (proxy will handle it)
    : process.env.REACT_APP_API_URL;

export enum ResultCodeEnum {
  Success = 0,
  Error = 1,
}

export const api = axios.create({
  baseURL: BACKEND_URL ? `${BACKEND_URL}/api` : '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
  timeout: 90000,
});

// Request interceptor to add JWT token
api.interceptors.request.use(
  (config) => {
    if (process.env.NODE_ENV === 'production') {
      if (
        window.location.protocol !== 'https:' ||
        !BACKEND_URL ||
        new URL(BACKEND_URL).protocol !== 'https:'
      ) {
        throw new Error(
          'Production requests require an HTTPS page and HTTPS API URL.'
        );
      }
    }
    const token = getSessionToken();
    if (token && config.headers && config.url !== '/health') {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (process.env.NODE_ENV === 'development') {
      console.log('API Request:', {
        method: config.method?.toUpperCase(),
        url: config.url,
        baseURL: config.baseURL,
      });
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const checkServerHealth = async (signal: AbortSignal) => {
  const { data } = await api.get<{ status: string }>('/health', {
    baseURL: BACKEND_URL,
    withCredentials: false,
    timeout: 5000,
    signal,
  });
  if (data?.status !== 'ok') {
    throw new Error('Server is starting');
  }
  return true;
};

// Only a rejection of the active session should sign the user out. Login also
// returns 401 for incorrect credentials, and other 403s can be permission errors.
export const subscribeToSessionExpiry = (onExpired: () => void) => {
  const interceptor = api.interceptors.response.use(
    undefined,
    (error: AxiosError<ApiResponse<unknown>>) => {
      const { config, response } = error;
      const token = getSessionToken();
      const expired =
        response?.status === 401 ||
        (response?.status === 403 &&
          Array.isArray(response.data?.messages) &&
          response.data.messages.includes('Invalid or expired token'));

      if (
        expired &&
        token &&
        config?.headers?.Authorization === `Bearer ${token}` &&
        config.url !== '/auth/login' &&
        config.url !== '/auth/register'
      ) {
        onExpired();
      }
      return Promise.reject(error);
    }
  );

  return () => api.interceptors.response.eject(interceptor);
};

// Operation Result Object format - all backend responses follow this structure
export type ApiResponse<T> = {
  resultCode: ResultCodeEnum;
  messages: string[];
  data: T;
};

// Types for backend responses
export type ApiError = {
  message: string;
  error?: string;
};

// Auth Types
export type RegisterRequestData = {
  email: string;
  username: string;
  password: string;
};

export type RegisterResponseData = {
  user: {
    id: number;
    email: string;
    username: string;
    createdAt?: string;
    updatedAt?: string;
  };
};

export type LoginRequestData = {
  email: string;
  password: string;
};

export type LoginResponseData = {
  userId: number;
  token?: string;
};

export type CurrentUserData = {
  id: number;
  email: string;
  login: string;
};

// User Types
export type User = {
  id: number;
  name: string;
  status?: string | null;
  photos: {
    small: string | null;
    large: string | null;
  };
  followed: boolean;
  email?: string;
  username?: string;
  login?: string;
};

export type UsersResponse = {
  items: User[];
  totalCount: number;
  error: string | null;
};

// Profile Types
export type ProfileContacts = {
  facebook: string | null;
  github: string | null;
  instagram: string | null;
  mainLink: string | null;
  twitter: string | null;
  vk: string | null;
  website: string | null;
  youtube: string | null;
};

export type Profile = {
  aboutMe: string;
  contacts: ProfileContacts;
  lookingForAJob: boolean;
  lookingForAJobDescription: string;
  fullName: string;
  userId: number;
  photos: {
    small: string | null;
    large: string | null;
  };
};

export type UpdateProfileRequestData = {
  aboutMe?: string;
  contacts?: ProfileContacts;
  lookingForAJob?: boolean;
  lookingForAJobDescription?: string;
  fullName?: string;
};

// Post Types
export type Post = {
  id: number;
  title: string;
  content: string;
  authorId: number;
  author?: User;
  createdAt?: string;
  updatedAt?: string;
};

export type CreatePostRequestData = {
  title: string;
  content: string;
};

export type UpdatePostRequestData = {
  title?: string;
  content?: string;
};

export type PostsResponseData = {
  posts: Post[];
  limit?: number;
  offset?: number;
};

export type PostResponseData = {
  post: Post;
};

// Dialog Types
export type Dialog = {
  id: number;
  userId: number;
  userName: string;
  lastMessage: string | null;
  lastMessageAddedAt: string | null;
  newMessages: number;
  photos: {
    small: string | null;
    large: string | null;
  };
};

export type DialogsResponseData = {
  items: Dialog[];
  totalCount: number;
};

export type Message = {
  id: number;
  body: string;
  senderId: number;
  recipientId: number;
  addedAt: string;
  viewed: boolean;
  spam: boolean;
  deletedBy: boolean;
};

export type MessagesResponseData = {
  items: Message[];
  totalCount: number;
};

export type SendMessageRequestData = {
  body: string;
};

export type MessageViewedStatus = {
  messageId: number;
  viewed: boolean;
};

export type NewMessagesCount = {
  userId: number;
  newMessages: number;
};

export type NewMessagesCountResponseData = {
  items: NewMessagesCount[];
};

// Captcha Type
export type CaptchaResponseData = {
  url: string;
};

// ==================== API Functions ====================

// Auth API
export const authAPI = {
  register: (data: RegisterRequestData) =>
    api.post<ApiResponse<RegisterResponseData>>('/auth/register', data),

  login: (data: LoginRequestData) =>
    api.post<ApiResponse<LoginResponseData>>('/auth/login', data),

  logout: () => api.post<ApiResponse<{}>>('/auth/logout'),

  me: () => api.get<ApiResponse<CurrentUserData>>('/auth/me'),
};

// Users API
export const usersAPI = {
  getUsers: (page = 1, count = 10, term = '', friends = false) =>
    api.get<UsersResponse>('/users', {
      params: { page, count, term, followed: friends || undefined },
    }),
};

// Profile API
export const profileAPI = {
  getProfile: (userId: number) => api.get<Profile>(`/profile/${userId}`),

  getStatus: (userId: number) => api.get<string>(`/profile/status/${userId}`),

  updateStatus: (status: string) =>
    api.put<ApiResponse<{}>>('/profile/status', { status }),

  updateProfile: (data: UpdateProfileRequestData) =>
    api.put<ApiResponse<{}>>('/profile', data),
};

// Follow API
export const followAPI = {
  checkFollow: (userId: number) => api.get<boolean>(`/follow/${userId}`),

  follow: (userId: number) => api.post<ApiResponse<{}>>(`/follow/${userId}`),

  unfollow: (userId: number) =>
    api.delete<ApiResponse<{}>>(`/follow/${userId}`),
};

// Posts API
export const postsAPI = {
  createPost: (data: CreatePostRequestData) =>
    api.post<ApiResponse<PostResponseData>>('/posts', data),

  getAllPosts: (limit?: number, offset?: number) =>
    api.get<ApiResponse<PostsResponseData>>('/posts', {
      params: { limit, offset },
    }),

  getPostById: (postId: number) =>
    api.get<ApiResponse<PostResponseData>>(`/posts/${postId}`),

  getPostsByAuthor: (authorId: number, limit?: number, offset?: number) =>
    api.get<ApiResponse<PostsResponseData>>(`/posts/author/${authorId}`, {
      params: { limit, offset },
    }),

  updatePost: (postId: number, data: UpdatePostRequestData) =>
    api.put<ApiResponse<PostResponseData>>(`/posts/${postId}`, data),

  deletePost: (postId: number) =>
    api.delete<ApiResponse<{}>>(`/posts/${postId}`),
};

// Security API
export const securityAPI = {
  getCaptchaUrl: () =>
    api.get<ApiResponse<CaptchaResponseData>>('/security/get-captcha-url'),
};

// Dialogs API
export const dialogsAPI = {
  startDialog: (userId: number) =>
    api.put<ApiResponse<{ id: number; userId: number }>>(`/dialogs/${userId}`),

  getAllDialogs: () => api.get<ApiResponse<DialogsResponseData>>('/dialogs'),

  getMessages: (userId: number, page = 1, count = 10) =>
    api.get<ApiResponse<MessagesResponseData>>(`/dialogs/${userId}/messages`, {
      params: { page, count },
    }),

  sendMessage: (userId: number, data: SendMessageRequestData) =>
    api.post<ApiResponse<Omit<Message, 'viewed' | 'spam' | 'deletedBy'>>>(
      `/dialogs/${userId}/messages`,
      data
    ),

  getMessageViewedStatus: (messageId: number) =>
    api.get<ApiResponse<MessageViewedStatus>>(
      `/dialogs/messages/${messageId}/viewed`
    ),

  markAsSpam: (messageId: number) =>
    api.post<ApiResponse<{}>>(`/dialogs/messages/${messageId}/spam`),

  deleteMessage: (messageId: number) =>
    api.delete<ApiResponse<{}>>(`/dialogs/messages/${messageId}`),

  restoreMessage: (messageId: number) =>
    api.put<ApiResponse<{}>>(`/dialogs/messages/${messageId}/restore`),

  getNewMessages: (userId: number, newerThen: string) =>
    api.get<ApiResponse<MessagesResponseData>>(
      `/dialogs/${userId}/messages/new`,
      {
        params: { newerThen },
      }
    ),

  getNewMessagesCount: () =>
    api.get<ApiResponse<NewMessagesCountResponseData>>(
      '/dialogs/messages/new/count'
    ),
};
