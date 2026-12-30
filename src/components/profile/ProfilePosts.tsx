import SendRoundedIcon from '@mui/icons-material/SendRounded';
import { Alert, Button, LinearProgress, TextField } from '@mui/material';
import { FC, FormEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Post } from 'src/api/api';
import { PostCard } from 'src/components/posts/PostCard';
import {
  useAuth,
  useCreatePost,
  useDeletePost,
  usePostsByAuthor,
  useUpdatePost,
} from 'src/lib/react-query/hooks';
import { ProfileType } from 'src/types';

import styles from './ProfilePosts.module.css';

type PostFormProps = {
  post?: Post;
  pending: boolean;
  failed: boolean;
  onSubmit: (draft: Pick<Post, 'title' | 'content'>) => Promise<void>;
  onCancel?: () => void;
};

const PostForm: FC<PostFormProps> = ({
  post,
  pending,
  failed,
  onSubmit,
  onCancel,
}) => {
  const { t } = useTranslation();
  const [title, setTitle] = useState(post?.title ?? '');
  const [content, setContent] = useState(post?.content ?? '');
  const submitting = useRef(false);
  const canSubmit = title.trim() && content.trim() && !pending;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit || submitting.current) {
      return;
    }
    submitting.current = true;
    try {
      await onSubmit({ title: title.trim(), content: content.trim() });
      setTitle('');
      setContent('');
    } catch {
      // The mutation error is shown inline. Keep the draft available for retry.
    } finally {
      submitting.current = false;
    }
  };

  const action = post ? 'profile.save' : 'posts.publish';
  const progress = post ? 'posts.saving' : 'posts.publishing';

  return (
    <form className={styles.form} onSubmit={submit}>
      <div className={styles.formHeader}>
        <h2>{t(post ? 'posts.editPost' : 'posts.newPost')}</h2>
        {onCancel && (
          <Button type="button" disabled={pending} onClick={onCancel}>
            {t('posts.cancel')}
          </Button>
        )}
        <Button
          className={styles.submit}
          type="submit"
          disabled={!canSubmit}
          variant="contained"
          disableElevation
          endIcon={!post && <SendRoundedIcon />}
        >
          {t(pending ? progress : action)}
        </Button>
      </div>
      <TextField
        fullWidth
        autoFocus={Boolean(post)}
        variant="standard"
        disabled={pending}
        placeholder={t('posts.title') ?? ''}
        inputProps={{ 'aria-label': t('posts.title') ?? '', maxLength: 255 }}
        InputProps={{ disableUnderline: true }}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        className={styles.title}
      />
      <TextField
        fullWidth
        variant="standard"
        disabled={pending}
        placeholder={t('posts.prompt') ?? ''}
        inputProps={{ 'aria-label': t('posts.content') ?? '' }}
        InputProps={{ disableUnderline: true }}
        value={content}
        onChange={(event) => setContent(event.target.value)}
        multiline
        minRows={2}
      />
      {failed && <Alert severity="error">{t('posts.saveFailed')}</Alert>}
    </form>
  );
};

type ProfilePostsProps = {
  profile: ProfileType;
  isOwner: boolean;
};

const ProfilePosts: FC<ProfilePostsProps> = ({ profile, isOwner }) => {
  const { t } = useTranslation();
  const { data: currentUser } = useAuth();
  const { data, isLoading, isError, refetch } = usePostsByAuthor(
    profile.userId ?? 0,
    {
      limit: 50,
      offset: 0,
    }
  );
  const createPost = useCreatePost();
  const deletePost = useDeletePost();
  const updatePost = useUpdatePost();
  const [editingId, setEditingId] = useState<number | null>(null);

  const handleDelete = (id: number) => {
    if (
      !deletePost.isPending &&
      window.confirm(String(t('posts.confirmDelete')))
    ) {
      deletePost.mutate(id);
    }
  };

  if (profile.userId === null) {
    return null;
  }

  return (
    <section className={styles.section}>
      {isOwner && (
        <PostForm
          pending={createPost.isPending}
          failed={createPost.isError}
          onSubmit={async (draft) => {
            await createPost.mutateAsync(draft);
          }}
        />
      )}
      <h2>{t('profile.posts')}</h2>
      {isLoading && <LinearProgress aria-label={t('posts.loading') ?? ''} />}
      {isError && (
        <Alert
          severity="error"
          action={
            <Button type="button" onClick={() => refetch()}>
              {t('settings.retry')}
            </Button>
          }
        >
          {t('posts.loadFailed')}
        </Alert>
      )}
      {deletePost.isError && (
        <Alert severity="error">{t('posts.deleteFailed')}</Alert>
      )}
      {!isError && data?.posts.length === 0 && (
        <p className={styles.empty}>{t('posts.empty')}</p>
      )}
      <ul className={styles.list}>
        {data?.posts.map((post) => (
          <li key={post.id}>
            {isOwner && editingId === post.id ? (
              <PostForm
                post={post}
                pending={updatePost.isPending}
                failed={updatePost.isError}
                onCancel={() => setEditingId(null)}
                onSubmit={async (draft) => {
                  await updatePost.mutateAsync({ id: post.id, params: draft });
                  setEditingId(null);
                }}
              />
            ) : (
              <PostCard
                post={post}
                profile={profile}
                isAuthor={isOwner && currentUser?.id === post.authorId}
                onDelete={handleDelete}
                onEdit={() => {
                  updatePost.reset();
                  setEditingId(post.id);
                }}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};

export default ProfilePosts;
