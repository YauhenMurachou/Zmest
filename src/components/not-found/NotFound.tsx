import { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

const NotFound: FC = () => {
  const { t } = useTranslation();

  return (
    <div
      style={{
        textAlign: 'center',
        padding: '50px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
      }}
    >
      <h1 style={{ fontSize: '48px', marginBottom: '20px' }}>404</h1>
      <h2 style={{ marginBottom: '20px' }}>{t('notFound.title')}</h2>
      <p style={{ marginBottom: '30px' }}>{t('notFound.description')}</p>
      <Link
        to="/"
        style={{
          padding: '10px 20px',
          backgroundColor: '#1976d2',
          color: 'white',
          textDecoration: 'none',
          borderRadius: '4px',
        }}
      >
        {t('notFound.home')}
      </Link>
    </div>
  );
};

export default NotFound;
