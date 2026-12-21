import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import { Alert, Button, IconButton, TextField, Tooltip } from '@mui/material';
import axios from 'axios';
import { Field, Form, Formik, FormikHelpers } from 'formik';
import { Switch, TextFieldProps, fieldToTextField } from 'formik-mui';
import { FC, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { ApiError, ApiResponse, ResultCodeEnum } from 'src/api/api';
import { contactFields } from 'src/components/common/organisms/profileInfo/contactFields';
import { EditProfileType } from 'src/types';
import {
  isProfileFormChanged,
  profileTextLimit,
  profileValidationSchema,
} from 'src/utils/validationForms';

import classes from './SettingsForm.module.css';

type Props = {
  onSubmit: (values: EditProfileType) => Promise<ApiResponse<unknown>>;
  editProfile: EditProfileType;
  children: ReactNode;
};

type ErrorResponse = Partial<Pick<ApiResponse<unknown>, 'messages'> & ApiError>;

const profileFields = [
  { name: 'fullName', pattern: /\b(fullName|username)\b/i },
  { name: 'aboutMe', pattern: /\baboutMe\b/i },
  {
    name: 'lookingForAJobDescription',
    pattern: /\blookingForAJobDescription\b/i,
  },
  ...contactFields.map(({ key }) => ({
    name: `contacts.${key}`,
    pattern: new RegExp(`\\b${key}\\b`, 'i'),
  })),
];

const getSaveMessages = (response?: ErrorResponse): string[] => {
  const { messages, message, error } = response ?? {};
  const hasText = (value: unknown): value is string =>
    typeof value === 'string' && value.trim().length > 0;
  const details = Array.isArray(messages) ? messages.filter(hasText) : [];
  if (details.length) {
    return details;
  }
  const description = [message, error].find(hasText);
  return description ? [description] : [];
};

const ProfileField: FC<TextFieldProps> = (props) => {
  const { t } = useTranslation();
  const { value, helperText, ...field } = fieldToTextField(props);

  return (
    <TextField
      {...field}
      value={value ?? ''}
      helperText={
        typeof helperText === 'string' && helperText.startsWith('validation.')
          ? t(helperText)
          : helperText
      }
      fullWidth
      size="small"
    />
  );
};

const SettingsForm: FC<Props> = ({ onSubmit, editProfile, children }) => {
  const { t } = useTranslation();

  const handleSubmit = async (
    values: EditProfileType,
    { resetForm, setFieldError, setStatus }: FormikHelpers<EditProfileType>
  ) => {
    setStatus(undefined);
    const changes = { ...values, fullName: values.fullName.trim() };
    let response: ErrorResponse | undefined;
    try {
      const result = await onSubmit(changes);
      if (result.resultCode === ResultCodeEnum.Success) {
        resetForm({ values: changes });
        setStatus('saved');
        return;
      }
      response = result;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        response = error.response?.data;
      }
    }

    const messages = getSaveMessages(response);
    for (const { name, pattern } of profileFields) {
      const errors = messages.filter((message) => pattern.test(message));
      if (errors.length) {
        setFieldError(name, errors.join(' '));
      }
    }
    setStatus({ messages });
  };

  return (
    <Formik
      initialValues={editProfile}
      validationSchema={profileValidationSchema}
      onSubmit={handleSubmit}
    >
      {({
        dirty,
        initialValues,
        isSubmitting,
        isValid,
        setStatus,
        status,
        values,
      }) => {
        const changed = dirty && isProfileFormChanged(values, initialValues);

        return (
          <Form
            className={classes.form}
            onChange={() => {
              if (status) {
                setStatus(undefined);
              }
            }}
          >
            <div className={classes.toolbar}>
              <div className={classes.actions}>
                <h1>{t('navbar.settings')}</h1>
                {dirty && (
                  <Tooltip title={t('settings.reset') ?? ''}>
                    <IconButton
                      type="reset"
                      disabled={isSubmitting}
                      aria-label={t('settings.reset') ?? ''}
                    >
                      <RestartAltIcon />
                    </IconButton>
                  </Tooltip>
                )}
                <Button
                  className={classes.save}
                  type="submit"
                  variant="contained"
                  disableElevation
                  startIcon={<CheckRoundedIcon />}
                  disabled={!changed || !isValid || isSubmitting}
                >
                  {t(isSubmitting ? 'settings.saving' : 'profile.save')}
                </Button>
              </div>
              {status?.messages && (
                <Alert severity="error">
                  {status.messages.join(' ') || t('settings.saveFailed')}
                </Alert>
              )}
              {status === 'saved' && !dirty && (
                <Alert severity="success" role="status">
                  {t('settings.saved')}
                </Alert>
              )}
            </div>
            {children}
            <div className={classes.columns}>
              <section className={classes.personal}>
                <h2>{t('settings.title')}</h2>
                <div className={classes.field}>
                  <label htmlFor="fullName">{t('settings.fullName')}</label>
                  <Field
                    name="fullName"
                    id="fullName"
                    component={ProfileField}
                    autoComplete="name"
                  />
                </div>
                <div className={classes.field}>
                  <label htmlFor="aboutMe">
                    {t('settings.about')}
                    <span aria-hidden="true">
                      {values.aboutMe.length} / {profileTextLimit}
                    </span>
                  </label>
                  <Field
                    name="aboutMe"
                    id="aboutMe"
                    component={ProfileField}
                    placeholder={t('settings.aboutPlaceholder')}
                    multiline
                    rows={3}
                  />
                </div>
                <label className={classes.job}>
                  {t('settings.job')}
                  <Field
                    name="lookingForAJob"
                    type="checkbox"
                    component={Switch}
                    edge="end"
                  />
                </label>
                <div className={classes.field}>
                  <label htmlFor="lookingForAJobDescription">
                    {t('profile.description')}
                  </label>
                  <Field
                    name="lookingForAJobDescription"
                    id="lookingForAJobDescription"
                    component={ProfileField}
                    placeholder={t('settings.jobPlaceholder')}
                  />
                </div>
              </section>
              <section className={classes.links}>
                <h2>{t('settings.links')}</h2>
                {contactFields.map(({ key, icon }) => (
                  <div className={classes.contact} key={key}>
                    <label htmlFor={`contacts.${key}`}>
                      {icon}
                      {t(`settings.contacts.${key}`)}
                    </label>
                    <Field
                      name={`contacts.${key}`}
                      id={`contacts.${key}`}
                      component={ProfileField}
                      placeholder={t('settings.linkPlaceholder')}
                      inputProps={{ inputMode: 'url', autoCapitalize: 'none' }}
                    />
                  </div>
                ))}
              </section>
            </div>
          </Form>
        );
      }}
    </Formik>
  );
};

export default SettingsForm;
