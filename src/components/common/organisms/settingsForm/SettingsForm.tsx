import { Button } from '@mui/material';
import axios from 'axios';
import { Field, Form, Formik, FormikHelpers } from 'formik';
import { CheckboxWithLabel, TextField } from 'formik-mui';
import { FC } from 'react';
import { useTranslation } from 'react-i18next';

import { ApiError, ApiResponse, ResultCodeEnum } from 'src/api/api';
import { EditProfileType } from 'src/types';
import {
  isProfileFormChanged,
  profielValidationSchema,
} from 'src/utils/validationForms';

import classes from './SettingsForm.module.css';

type Props = {
  onSubmit: (values: EditProfileType) => Promise<ApiResponse<unknown>>;
  editProfile: EditProfileType;
  toggleEditMode?: () => void;
};

const FIELD_NAMES = [
  'fullName',
  'aboutMe',
  'lookingForAJobDescription',
  'contacts.facebook',
  'contacts.github',
  'contacts.vk',
  'contacts.instagram',
  'contacts.twitter',
  'contacts.website',
  'contacts.youtube',
  'contacts.mainLink',
];

type ErrorResponse = Partial<Pick<ApiResponse<unknown>, 'messages'> & ApiError>;

const SettingsForm: FC<Props> = ({ onSubmit, editProfile, toggleEditMode }) => {
  const { t } = useTranslation();

  const handleSubmit = async (
    values: EditProfileType,
    { resetForm, setFieldError, setStatus }: FormikHelpers<EditProfileType>
  ) => {
    let response: ErrorResponse | undefined;
    setStatus(undefined);
    try {
      const data = await onSubmit(values);
      if (data.resultCode === ResultCodeEnum.Success) {
        resetForm({ values });
        return;
      }
      response = data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        response = error.response?.data;
      }
    }

    const { messages: responseMessages, message, error } = response ?? {};
    const messages = Array.isArray(responseMessages)
      ? responseMessages.filter(
          (message) => typeof message === 'string' && message.trim()
        )
      : [];
    for (const field of FIELD_NAMES) {
      const fieldName = field.replace('contacts.', '');
      const fieldPattern = new RegExp(`\\b${fieldName}\\b`, 'i');
      const matchingMessages = messages.filter((message) =>
        fieldPattern.test(message)
      );
      if (matchingMessages.length) {
        setFieldError(field, matchingMessages.join(' '));
      }
    }
    setStatus(
      messages.join(' ') ||
        [message, error].find(
          (description) => typeof description === 'string' && description.trim()
        ) ||
        t('settings.error')
    );
  };

  return (
    <>
      <Formik
        onSubmit={handleSubmit}
        initialValues={editProfile}
        validationSchema={profielValidationSchema}
      >
        {({
          dirty,
          initialValues,
          values,
          status,
          setStatus,
          isSubmitting,
        }) => {
          const isFormChanged = isProfileFormChanged(values, initialValues);

          return (
            <Form
              className={classes.formWrapper}
              onChange={() => {
                if (status) setStatus(undefined);
              }}
            >
              <h3 className={classes.title}>{t('settings.title')}</h3>
              {status && (
                <div className={classes.error} role="alert">
                  {status}
                </div>
              )}
              <div className={classes.property}>
                <Field
                  name="fullName"
                  id="fullName"
                  component={TextField}
                  variant="standard"
                  helperText={t('settings.fullName')}
                />
              </div>
              <div className={classes.property}>
                <Field
                  name="aboutMe"
                  id="aboutMe"
                  component={TextField}
                  variant="standard"
                  helperText="aboutMe"
                />
              </div>
              <div className={classes.property}>
                <Field
                  Label={{ label: t('settings.job') }}
                  name="lookingForAJob"
                  id="lookingForAJob"
                  type="checkbox"
                  component={CheckboxWithLabel}
                  style={{ display: 'flex' }}
                />
              </div>
              <div className={classes.property}>
                <Field
                  name="lookingForAJobDescription"
                  id="lookingForAJobDescription"
                  component={TextField}
                  variant="standard"
                  helperText="lookingForAJobDescription"
                />
              </div>
              <div className={classes.contactsWrapper}>
                <h4 className={classes.title}>contacts</h4>
                <div className={classes.contacts}>
                  {Object.entries(values.contacts).map(([contact, value]) => (
                    <Field
                      key={contact}
                      name={`contacts.${contact}`}
                      id={`contacts.${contact}`}
                      value={value ?? ''}
                      component={TextField}
                      variant="standard"
                      helperText={contact}
                      className={classes.contact}
                    />
                  ))}
                </div>
              </div>
              <div className={classes.buttons}>
                <Button
                  variant="contained"
                  color="primary"
                  type="submit"
                  disabled={!dirty || !isFormChanged || isSubmitting}
                >
                  {t('profile.save')}
                </Button>
                <Button
                  variant="contained"
                  color="secondary"
                  type="button"
                  onClick={toggleEditMode}
                >
                  {t('profile.back')}
                </Button>
              </div>
            </Form>
          );
        }}
      </Formik>
    </>
  );
};

export default SettingsForm;
