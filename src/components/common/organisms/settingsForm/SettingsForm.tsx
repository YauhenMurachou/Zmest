import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import { Alert, Button, IconButton, TextField, Tooltip } from '@mui/material';
import { Field, Form, Formik } from 'formik';
import { Switch, TextFieldProps, fieldToTextField } from 'formik-mui';
import { FC, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { contactFields } from 'src/components/common/organisms/profileInfo/contactFields';
import { EditProfileType } from 'src/types';
import {
  isProfileFormChanged,
  profileTextLimit,
  profileValidationSchema,
} from 'src/utils/validationForms';

import classes from './SettingsForm.module.css';

type Props = {
  onSubmit: (values: EditProfileType) => Promise<void>;
  editProfile: EditProfileType;
  children: ReactNode;
};

const ProfileField: FC<TextFieldProps> = (props) => {
  const { t } = useTranslation();
  const { value, helperText, ...field } = fieldToTextField(props);

  return (
    <TextField
      {...field}
      value={value ?? ''}
      helperText={typeof helperText === 'string' ? t(helperText) : undefined}
      fullWidth
      size="small"
    />
  );
};

const SettingsForm: FC<Props> = ({ onSubmit, editProfile, children }) => {
  const { t } = useTranslation();

  return (
    <Formik
      initialValues={editProfile}
      validationSchema={profileValidationSchema}
      onSubmit={async (values, { resetForm, setStatus }) => {
        setStatus(undefined);
        try {
          const changes = { ...values, fullName: values.fullName.trim() };
          await onSubmit(changes);
          resetForm({ values: changes });
          setStatus('saved');
        } catch {
          setStatus('error');
        }
      }}
    >
      {({ dirty, initialValues, isSubmitting, isValid, status, values }) => {
        const changed = dirty && isProfileFormChanged(values, initialValues);

        return (
          <Form className={classes.form}>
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
              {status === 'error' && (
                <Alert severity="error">{t('settings.saveFailed')}</Alert>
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
