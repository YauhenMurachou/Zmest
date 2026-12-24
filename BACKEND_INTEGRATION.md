# Backend Integration Guide

This project is now integrated with the new backend API from [be_zmest](https://github.com/YauhenMurachou/be_zmest).

## Backend API Overview

The backend is a RESTful API built with Node.js, Express, TypeScript, and PostgreSQL. It uses JWT (JSON Web Tokens) for authentication.

### Base URL Configuration

Use the backend origin in `.env.local` for local development. The client adds `/api` once and the development proxy forwards it unchanged.

```env
REACT_APP_API_URL=http://localhost:3000
```

For production, serve the app over HTTPS and set an HTTPS backend origin before building.
```env
REACT_APP_API_URL=https://your-backend.railway.app
```

The API instance is configured in `src/api/api.ts` and automatically uses this environment variable.

## General chat

Run `npm run migrate` in `be_zmest` before starting the updated backend. For
local development run the API on port 3000 and the frontend with
`PORT=3001 npm start`. General chat uses the same `REACT_APP_API_URL` origin
as the REST API. Only loopback development supports plain WebSockets.

The signed-in session requests a one-use ticket from `POST /api/chat/ticket`
through the shared API client. The browser connects directly to `/api/chat`
over WebSocket and submits the ticket in the first frame. Keep the bearer
token out of WebSocket connections and URLs. The server sends an initial
history of up to 100 messages, including an empty list for a new room, then
streams new messages. The composer uses `POST /api/chat/messages` and clears
the draft after the server saves it. Private dialogs still use `/api/dialogs`.

For production, use one API process and forward WSS upgrades to it. See the
backend deployment guide for the trusted proxy and `FRONTEND_URL` settings.

## Authentication

The shared Axios client attaches the active bearer token to backend requests.

### Available Auth Endpoints

- **POST** `/api/auth/register` - Register a new user
- **POST** `/api/auth/login` - Login user
- **GET** `/api/auth/me` - Get current authenticated user
- **POST** `/api/auth/logout` - End the current session on the client

### Usage Example

```typescript
import { useAuth, useLogin, useRegister, useLogout } from 'src/lib/react-query/hooks';

// Register
const registerMutation = useRegister();
registerMutation.mutate({
  email: 'user@example.com',
  username: 'johndoe',
  password: 'password123',
});

// Login
const loginMutation = useLogin();
loginMutation.mutate({
  email: 'user@example.com',
  password: 'password123',
});

// Get current user
const { data: user, isLoading } = useAuth();

// Logout
const logoutMutation = useLogout();
logoutMutation.mutate();
```

## Posts API

### Available Posts Endpoints

- **GET** `/api/posts?limit=50&offset=0` - Get all posts (with pagination)
- **GET** `/api/posts/:id` - Get post by ID
- **GET** `/api/posts/author/:authorId?limit=50&offset=0` - Get posts by author
- **POST** `/api/posts` - Create a new post (requires authentication)
- **PUT** `/api/posts/:id` - Update a post (requires authentication, author only)
- **DELETE** `/api/posts/:id` - Delete a post (requires authentication, author only)

### Usage Example

```typescript
import {
  usePosts,
  usePost,
  usePostsByAuthor,
  useCreatePost,
  useUpdatePost,
  useDeletePost
} from 'src/lib/react-query/hooks';

// Get all posts with pagination
const { data: postsData, isLoading } = usePosts({
  limit: 50,
  offset: 0,
});

// Get single post
const { data: post, isLoading } = usePost(postId);

// Get posts by author
const { data: authorPosts, isLoading } = usePostsByAuthor(authorId, {
  limit: 20,
  offset: 0,
});

// Create post
const createPostMutation = useCreatePost();
createPostMutation.mutate({
  title: 'My First Post',
  content: 'This is the content of my post',
});

// Update post
const updatePostMutation = useUpdatePost();
updatePostMutation.mutate({
  id: postId,
  params: {
    title: 'Updated Title',
    content: 'Updated content',
  },
});

// Delete post
const deletePostMutation = useDeletePost();
deletePostMutation.mutate({
  id: postId,
  authorId: currentUserId,
});
```

## API Response Types

### Authentication responses

The shared client in [src/api/api.ts](./src/api/api.ts) defines the response types.
[authApi.ts](./src/api/authApi.ts) unwraps successful results. Registration returns
user data. Login returns a user ID and provides the session token. The current-user
request provides the identity used to restore the session.

### Post

```typescript
{
  id: number;
  title: string;
  content: string;
  authorId: number;
  author?: User;
  createdAt?: string;
  updatedAt?: string;
}
```

### Posts Response

```typescript
{
  posts: Post[];
  limit?: number;
  offset?: number;
}
```

## Token Management

[sessionToken.ts](./src/api/sessionToken.ts) uses `sessionStorage` by default.
Selecting **Remember me** stores the token in `localStorage` instead. Neither
option changes the expiry set by the server. Logout clears both stores and
the current-user cache.

## Error Handling

A 401 from login leaves the form open for correction. A 401 for the active
session or a 403 reporting an expired token clears the session and returns
the user to `#/login`. Other permission failures leave the session intact.
Keep credentials and raw Axios errors out of logs.

## API clients

The Query hooks for authentication and posts and the Redux flows for users,
profiles and dialogs share the same Axios client. Check the domain modules in
[src/api](./src/api) for current request paths and response handling.

## Health check

Check the backend directly. The health route lives outside the API prefix.

```bash
curl --fail http://localhost:3000/health
```

## Next Steps

1. **Set up environment variable**: Set the backend origin in `.env.local`
2. **Test authentication**: Try registering and logging in
3. **Test posts**: Create, read, update, and delete posts
4. **Update components**: Migrate your components to use the new hooks
5. **Deploy**: Update `REACT_APP_API_URL` for production deployment

## Backend Deployment

See the backend repository for deployment instructions:
- [QUICK_DEPLOY.md](https://github.com/YauhenMurachou/be_zmest/blob/main/QUICK_DEPLOY.md) - Quick start guide
- [DEPLOYMENT.md](https://github.com/YauhenMurachou/be_zmest/blob/main/DEPLOYMENT.md) - Detailed deployment instructions

Recommended platforms:
- **Railway** - Easiest setup, includes PostgreSQL
- **Render** - Good free tier, automatic SSL
- **Fly.io** - Fast performance, global edge
