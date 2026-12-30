import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { GetPostsParams, UpdatePostParams, postsApi } from 'src/api/postsApi';
import { queryKeys } from 'src/lib/react-query/queryKeys';

export const usePostsByAuthor = (
  authorId: number,
  params: GetPostsParams = {}
) =>
  useQuery({
    queryKey: queryKeys.posts.byAuthor(authorId, params),
    queryFn: () => postsApi.getPostsByAuthor(authorId, params),
    enabled: authorId > 0,
  });

const usePostMutation = <T, R>(mutationFn: (variables: T) => Promise<R>) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    // A lost response doesn't mean that a write failed. Leave retries to the user.
    retry: false,
    networkMode: 'always',
    onSuccess: () =>
      client.invalidateQueries({ queryKey: queryKeys.posts.all }),
  });
};

export const useCreatePost = () => usePostMutation(postsApi.createPost);

export const useUpdatePost = () =>
  usePostMutation(({ id, params }: { id: number; params: UpdatePostParams }) =>
    postsApi.updatePost(id, params)
  );

export const useDeletePost = () => usePostMutation(postsApi.deletePost);
