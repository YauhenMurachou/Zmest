import * as Yup from 'yup';

import i18n from 'src/i18n';

const { t } = i18n;

const contactPattern = /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}([/?#]\S*)?$/i;

export const contactUrl = (value: string) => {
  if (!contactPattern.test(value)) {
    return null;
  }
  return /^https?:/i.test(value) ? value : `https://${value}`;
};

const validateContact = Yup.string()
  .trim()
  .nullable()
  .matches(contactPattern, {
    message: 'validation.domain',
    excludeEmptyString: true,
  });

export const profileTextLimit = 25;
const longStringValidate = Yup.string()
  .trim()
  .max(profileTextLimit, 'validation.long');

export const newPostSchema = Yup.object().shape({
  newPost: Yup.string()
    .min(3, 'Too Short!')
    .max(30, 'Too Long Post, maximum length 30 symbols!'),
});

export const profileValidationSchema = Yup.object().shape({
  fullName: Yup.string()
    .trim()
    .min(3, 'validation.short')
    .max(100, 'validation.long')
    .required('validation.required'),
  aboutMe: longStringValidate,
  lookingForAJob: Yup.boolean(),
  lookingForAJobDescription: longStringValidate,
  contacts: Yup.object().shape({
    facebook: validateContact,
    github: validateContact,
    vk: validateContact,
    instagram: validateContact,
    twitter: validateContact,
    website: validateContact,
    youtube: validateContact,
    mainLink: validateContact,
  }),
});

export const loginValidationSchema = Yup.object().shape({
  email: Yup.string()
    .max(35, t('validation.long') as string)
    .required(t('validation.required') as string)
    .email(t('validation.email') as string),
  password: Yup.string()
    .max(15, t('validation.long') as string)
    .required(t('validation.required') as string),
});

export const registerValidationSchema = Yup.object().shape({
  email: Yup.string()
    .max(100, t('validation.long') as string)
    .required(t('validation.required') as string)
    .email(t('validation.email') as string),
  username: Yup.string()
    .min(
      3,
      (t('validation.short') as string) ||
        'Username must be at least 3 characters'
    )
    .max(30, t('validation.long') as string)
    .required(t('validation.required') as string)
    .matches(
      /^[a-zA-Z0-9_]+$/,
      (t('validation.usernameFormat') as string) ||
        'Username can only contain letters, numbers, and underscores'
    ),
  password: Yup.string()
    .min(
      6,
      (t('validation.short') as string) ||
        'Password must be at least 6 characters'
    )
    .max(100, t('validation.long') as string)
    .required(t('validation.required') as string),
});

type ProfileFields = {
  [name: string]: string | boolean | null | ProfileFields;
};

export const isProfileFormChanged = (
  values: ProfileFields,
  initialValues: ProfileFields
): boolean =>
  Object.entries(values).some(([key, field]) => {
    const initial = initialValues[key];
    if (field && typeof field === 'object') {
      return isProfileFormChanged(
        field,
        initial && typeof initial === 'object' ? initial : {}
      );
    }
    if (typeof field === 'boolean') {
      return field !== initial;
    }
    return (field?.trim() ?? '') !== (typeof initial === 'string' ? initial.trim() : '');
  });
