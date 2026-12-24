import { FC, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { Redirect } from 'react-router-dom';

import BigLogo from 'src/components/common/atoms/bigLogo/BigLogo';
import ChangeLanguage from 'src/components/common/molecules/changeLanguage/ChangeLanguage';
import { RootState } from 'src/redux/redux-store';

import styles from './Login.module.css';

import LoginForm from './LoginForm';

const Login: FC = () => {
  const { t } = useTranslation();
  const { isAuth, userId } = useSelector((state: RootState) => state.auth);
  const [registering, setRegistering] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');

  if (isAuth && userId !== null) {
    return <Redirect to={`/Profile/${userId}`} />;
  }

  return (
    <main className={styles.page}>
      <aside className={styles.landscape}>
        <BigLogo />
        <div className={styles.caption}>
          <p>{t('aside.title')}</p>
          <span>{t('aside.social')}</span>
        </div>
      </aside>
      <div className={styles.language}>
        <ChangeLanguage />
      </div>
      <section className={styles.panel}>
        <LoginForm
          key={registering ? 'register' : 'login'}
          registering={registering}
          registeredEmail={registeredEmail}
          onSwitch={(email = '') => {
            setRegisteredEmail(email);
            setRegistering(!registering);
          }}
        />
      </section>
      <small className={styles.copyright}>
        © {new Date().getFullYear()} Zmest
      </small>
    </main>
  );
};

export default Login;
