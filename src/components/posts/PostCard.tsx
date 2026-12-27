import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { IconButton } from '@mui/material';
import { FC } from 'react';
import { useTranslation } from 'react-i18next';

import { Post } from 'src/api/api';
import ProfileAvatar from 'src/components/common/atoms/profileAvatar/ProfileAvatar';
import { ProfileType } from 'src/types';
import { getLocale } from 'src/utils/locale';

import styles from './PostCard.module.css';

export const formatPostDate = (dateStr?: string, language?: string) => {
  const date = new Date(dateStr ?? '');
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return date.toLocaleString(getLocale(language), {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

type PostCardProps = {
  post: Post;
  profile: ProfileType;
  isAuthor: boolean;
  onDelete: (id: number, authorId: number) => void;
  onEdit: () => void;
};

export const PostCard: FC<PostCardProps> = ({
  post,
  profile,
  isAuthor,
  onDelete,
  onEdit,
}) => {
  const { t, i18n } = useTranslation();

  return (
    <article className={styles.card}>
      <div className={styles.header}>
        <ProfileAvatar
          name={profile.fullName}
          photo={profile.photos?.small || profile.photos?.large}
          className={styles.avatar}
        />
        <div className={styles.author}>
          <strong>{profile.fullName}</strong>
          <time dateTime={post.createdAt}>
            {formatPostDate(post.createdAt, i18n.resolvedLanguage)}
          </time>
        </div>
        {isAuthor && (
          <div className={styles.actions}>
            <IconButton
              type="button"
              aria-label={t('posts.editPost') ?? ''}
              onClick={onEdit}
            >
              <EditOutlinedIcon fontSize="small" />
            </IconButton>
            <IconButton
              type="button"
              aria-label={t('profile.removePost') ?? ''}
              onClick={() => onDelete(post.id, post.authorId)}
            >
              <DeleteOutlineRoundedIcon fontSize="small" />
            </IconButton>
          </div>
        )}
      </div>
      <h3>{post.title}</h3>
      <p>{post.content}</p>
    </article>
  );
};
