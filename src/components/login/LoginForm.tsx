import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import { Alert, Button, InputAdornment, TextField } from '@mui/material';
import { Field, Form, Formik, FormikHelpers } from 'formik';
import {
  CheckboxWithLabel,
  TextFieldProps,
  fieldToTextField,
} from 'formik-mui';
import { FC, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AuthError } from 'src/api/authApi';
import PasswordIcon from 'src/components/common/atoms/passwordIcon/PasswordIcon';
import ServerWait from 'src/components/common/molecules/serverWait/ServerWait';
import { useLogin, useRegister, useServerReady } from 'src/lib/react-query/hooks';
import {
  loginValidationSchema,
  registerValidationSchema,
} from 'src/utils/validationForms';

import styles from './Login.module.css';

const AuthField: FC<TextFieldProps> = (props) => {
  const { t } = useTranslation();
  const { helperText, label, name, ...field } = fieldToTextField(props);

  return (
    <div className={styles.field}>
      <label htmlFor={name}>{label}</label>
      <TextField
        {...field}
        id={name}
        name={name}
        fullWidth
        helperText={typeof helperText === 'string' ? t(helperText) : helperText}
      />
    </div>
  );
};

type FormValues = {
  email: string;
  username: string;
  password: string;
  rememberMe: boolean;
};

type Props = {
  registering: boolean;
  registeredEmail: string;
  onSwitch: (email?: string) => void;
};

const LoginForm: FC<Props> = ({ registering, registeredEmail, onSwitch }) => {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const login = useLogin();
  const register = useRegister();
  const { isLoading, isError, refetch } = useServerReady();

  const handleSubmit = async (
    values: FormValues,
    { setFieldError, setStatus }: FormikHelpers<FormValues>
  ) => {
    if (isLoading || isError) {
      return;
    }
    setStatus(undefined);
    const email = values.email.trim();
    const { password, rememberMe } = values;
    try {
      if (registering) {
        const user = await register.mutateAsync({
          email,
          username: values.username.trim(),
          password,
        });
        onSwitch(user.email);
        return;
      }
      await login.mutateAsync({ email, password, rememberMe });
    } catch (error) {
      if (error instanceof AuthError) {
        if (error.field) {
          setFieldError(error.field, error.key);
        } else {
          setStatus(error.key);
        }
        return;
      }
      setStatus(registering ? 'register.error' : 'login.error');
    }
  };

  return (
    <Formik
      initialValues={{
        email: registeredEmail,
        username: '',
        password: '',
        rememberMe: false,
      }}
      validationSchema={
        registering ? registerValidationSchema : loginValidationSchema
      }
      onSubmit={handleSubmit}
    >
      {({ isSubmitting, setStatus, status, submitCount }) => (
        <Form
          noValidate
          className={styles.form}
          onChange={() => {
            if (status) {
              setStatus(undefined);
            }
          }}
        >
          <h1>{t(registering ? 'register.title' : 'login.title')}</h1>
          {registeredEmail && !submitCount ? (
            <Alert severity="success" role="status" className={styles.intro}>
              {t('register.success')}
            </Alert>
          ) : (
            <p className={styles.intro}>
              {t(registering ? 'register.intro' : 'login.intro')}
            </p>
          )}
          <Field
            component={AuthField}
            name="email"
            type="email"
            autoComplete="username"
            label={t('login.email')}
            placeholder={t('login.emailPlaceholder')}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <MailOutlineRoundedIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
          {registering && (
            <Field
              component={AuthField}
              name="username"
              autoComplete="nickname"
              label={t('register.username')}
              placeholder={t('register.usernamePlaceholder')}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonOutlineRoundedIcon fontSize="small" />
                  </InputAdornment>
                ),
              }}
            />
          )}
          <Field
            component={AuthField}
            name="password"
            type={visible ? 'text' : 'password'}
            autoFocus={Boolean(registeredEmail)}
            autoComplete={registering ? 'new-password' : 'current-password'}
            label={t('login.password')}
            placeholder={t(
              registering
                ? 'register.passwordPlaceholder'
                : 'login.passwordPlaceholder'
            )}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <LockOutlinedIcon fontSize="small" />
                </InputAdornment>
              ),
              endAdornment: (
                <PasswordIcon
                  showPassword={visible}
                  onToggle={() => setVisible(!visible)}
                />
              ),
            }}
          />
          {!registering && (
            <Field
              type="checkbox"
              component={CheckboxWithLabel}
              name="rememberMe"
              size="small"
              Label={{ label: t('login.remember'), className: styles.remember }}
            />
          )}
          {status && <Alert severity="error">{t(status)}</Alert>}
          {(isLoading || isSubmitting) && <ServerWait />}
          {isError && (
            <Alert
              severity="error"
              action={
                <Button type="button" color="inherit" onClick={() => refetch()}>
                  {t('settings.retry')}
                </Button>
              }
            >
              {t('server.unavailable')}
            </Alert>
          )}
          <Button
            fullWidth
            variant="contained"
            disableElevation
            className={styles.submit}
            type="submit"
            disabled={isSubmitting || isLoading || isError}
            endIcon={!isSubmitting && <ArrowForwardRoundedIcon />}
          >
            {isSubmitting
              ? t(registering ? 'register.registering' : 'login.loggingIn')
              : t(registering ? 'register.register' : 'login.enter')}
          </Button>
          <div className={styles.switch}>
            {t(registering ? 'register.haveAccount' : 'login.account')}
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={() => onSwitch()}
            >
              {t(registering ? 'login.enter' : 'login.registration')}
            </Button>
          </div>
        </Form>
      )}
    </Formik>
  );
};

export default LoginForm;
