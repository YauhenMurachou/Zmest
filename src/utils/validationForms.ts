import * as Yup from 'yup';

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

const username = Yup.string()
  .trim()
  .min(3, 'validation.short')
  .max(100, 'validation.long')
  .required('validation.required');

export const profileValidationSchema = Yup.object().shape({
  fullName: username,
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

const email = Yup.string()
  .trim()
  .max(255, 'validation.long')
  .required('validation.required')
  .email('validation.email');

const password = Yup.string().required('validation.required');

export const loginValidationSchema = Yup.object({ email, password });

export const registerValidationSchema = Yup.object({
  email,
  username,
  password: password.min(6, 'validation.passwordLength').max(100, 'validation.long'),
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
