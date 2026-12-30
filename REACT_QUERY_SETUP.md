# TanStack Query (React Query) Integration Guide

This project has been set up with TanStack Query for better data fetching and state management, integrated with the [be_zmest backend](https://github.com/YauhenMurachou/be_zmest).

## Backend Integration

This project is configured to work with the new backend API. See [BACKEND_INTEGRATION.md](./BACKEND_INTEGRATION.md) for detailed backend API documentation.

## Installation

Run `npm ci` in the project root to install the locked dependencies.

## Project Structure

```
src/
├── api/
│   ├── api.ts                      # Axios instance with JWT interceptor
│   ├── authApi.ts                  # Authentication API functions
│   └── postsApi.ts                 # Posts API functions
├── lib/
│   └── react-query/
│       ├── queryClient.ts          # QueryClient configuration
│       ├── queryKeys.ts             # Centralized query keys factory
│       └── hooks/
│           ├── useAuth.ts          # Authentication hooks
│           ├── usePosts.ts         # Posts hooks
│           └── index.ts            # Exports all hooks
└── providers/
    └── QueryProvider.tsx           # QueryClientProvider wrapper
```

## Usage Examples

### Authentication

Use `useAuth()` for the current identity. Registration and login are separate
mutations. See [authentication](./BACKEND_INTEGRATION.md#authentication) for
the login and logout flow.

### Posts

```typescript
import {
  usePostsByAuthor,
  useCreatePost,
  useUpdatePost,
  useDeletePost
} from 'src/lib/react-query/hooks';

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
deletePostMutation.mutate(postId);
```

The cache key includes the author, limit and offset. Successful writes
invalidate the cached post lists. The form keeps the draft after an error.

## Migration Strategy

You can gradually migrate from Redux/Thunk to React Query:

1. **Start with new features** - Use React Query hooks for new API calls
2. **Migrate incrementally** - Replace Redux thunks one feature at a time
3. **Keep Redux for local state** - Continue using Redux for UI state that doesn't come from the server
4. **Coexistence** - Both can work together during migration

## Query Keys

All query keys are centralized in `src/lib/react-query/queryKeys.ts`. This ensures:
- Consistency across the app
- Easy invalidation
- Type safety
- Better debugging

## Configuration

The QueryClient is configured in `src/lib/react-query/queryClient.ts` with:
- `refetchOnWindowFocus: false` - Prevents refetching when window regains focus
- `retry: 1` - The default allows one retry. Authentication and post mutations disable retries.
- `staleTime: 5 minutes` - Data is considered fresh for 5 minutes

You can adjust these settings based on your needs.

## DevTools

React Query DevTools are automatically included in development mode. Press the floating button in the bottom-left corner to open the DevTools panel.

## Backend configuration

Set the backend origin in `.env.local` for development. Use the production
HTTPS origin at build time. See [the API setup](./BACKEND_INTEGRATION.md#base-url-configuration)
and [deployment guide](./DEPLOYMENT.md).
