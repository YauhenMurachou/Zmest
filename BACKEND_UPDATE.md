# Backend API Update - Operation Result Object Format

The frontend has been updated to match the new backend API structure from [be_zmest](https://github.com/YauhenMurachou/be_zmest).

## Key Changes

### 1. Operation Result Object Format

Authentication and posts use this envelope. Other requests, such as profile and status reads, return their data directly.

```typescript
{
  resultCode: 0,      // 0 = success, 1 = error
  messages: [],       // Empty array if success, error messages if error
  data: {}            // Response data (varies by endpoint)
}
```

### 2. Updated Response Types

#### Register Response
```typescript
{
  resultCode: 0,
  messages: [],
  data: {
    user: {
      id: number;
      email: string;
      username: string;
      createdAt?: string;
      updatedAt?: string;
    }
  }
}
```

#### Login Response
```typescript
{
  resultCode: 0,
  messages: [],
  data: {
    userId: number;
    token: string;
  }
}
```

Login provides the token in `data.token` and the `Authorization` header. Registration returns `data.user` without starting a session.

#### Get Current User Response
```typescript
{
  resultCode: 0,
  messages: [],
  data: {
    id: number;
    email: string;
    login: string;  // Note: "login" not "username"
  }
}
```

#### Post Response
```typescript
{
  resultCode: 0,
  messages: [],
  data: {
    post: {
      id: number;
      title: string;
      content: string;
      authorId: number;
      author?: User;
      createdAt?: string;
      updatedAt?: string;
    }
  }
}
```

#### Posts List Response
```typescript
{
  resultCode: 0,
  messages: [],
  data: {
    posts: Post[];
    limit: number;
    offset: number;
  }
}
```

### 3. Error Response Format

```typescript
{
  resultCode: 1,
  messages: ["Error message here"],
  data: {}
}
```

## Updated API Functions

### Authentication API (`src/api/authApi.ts`)

- ✅ `register()` - Handles Operation Result Object format
- ✅ `login()` - Reads the login result and saves the token
- ✅ `logout()` - **NEW**: `POST /api/auth/logout` endpoint
- ✅ `getCurrentUser()` - Maps `login` field to `username` for compatibility

### Posts API (`src/api/postsApi.ts`)

- ✅ All endpoints updated to handle Operation Result Object format
- ✅ Proper error handling with `resultCode` checks
- ✅ Extracts data from `response.data.data` structure

## Token Management

The login client reads `data.token` and falls back to the `Authorization`
header. The shared Axios client attaches the token from `localStorage` to
backend requests as a bearer token. Logout and HTTP 401 clear the stored token.

## Updated Components

### RegisterForm (`src/components/login/RegisterForm.tsx`)

- ✅ Updated error handling for Operation Result Object format
- ✅ Handles `resultCode: 1` errors
- ✅ Maps error messages to form fields
- ✅ Supports validation error details

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Sign in and receive a bearer token
- `POST /api/auth/logout` - **NEW** - Logout user (requires auth)
- `GET /api/auth/me` - Get current user (returns `login` field)

### Posts

- `GET /api/posts?limit=50&offset=0` - Get all posts
- `GET /api/posts/:id` - Get post by ID
- `GET /api/posts/author/:authorId?limit=50&offset=0` - Get posts by author
- `POST /api/posts` - Create post (requires auth)
- `PUT /api/posts/:id` - Update post (requires auth, author only)
- `DELETE /api/posts/:id` - Delete post (requires auth, author only)

## Testing

### Test Registration

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "username": "testuser",
    "password": "password123"
  }'
```

Expected response:
```json
{
  "resultCode": 0,
  "messages": [],
  "data": {
    "user": {
      "id": 1,
      "email": "test@example.com",
      "username": "testuser",
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

Use the newly created account to sign in.

### Test Login

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "rememberMe": false
  }'
```

Expected response:
```json
{
  "resultCode": 0,
  "messages": [],
  "data": {
    "userId": 1,
    "token": "<redacted>"
  }
}
```

## Troubleshooting

If login succeeds but the session is missing, verify that the login response
provides a token and the current-user request carries the bearer header. Check
the origin and HTTPS configuration in [Backend integration](./BACKEND_INTEGRATION.md).
Keep token values out of logs and screenshots.
