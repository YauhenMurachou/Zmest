import { Pagination } from '@mui/material';
import { FC } from 'react';
import { useTranslation } from 'react-i18next';

type Props = {
  pagesCount: number;
  currentPage: number;
  onChange: (page: number) => void;
};

const UsersPagination: FC<Props> = ({ pagesCount, currentPage, onChange }) => {
  const { t } = useTranslation();
  if (pagesCount < 2) {
    return null;
  }

  return (
    <Pagination
      size="small"
      siblingCount={0}
      color="primary"
      aria-label={t('users.pages') ?? ''}
      getItemAriaLabel={(type, number) => {
        if (type === 'previous' || type === 'next') {
          return t(`dialogs.${type}`) ?? '';
        }
        return t('dialogs.page', { number }) ?? '';
      }}
      count={pagesCount}
      page={currentPage}
      onChange={(_, selected) => {
        if (selected !== currentPage) {
          onChange(selected);
        }
      }}
    />
  );
};

export default UsersPagination;
