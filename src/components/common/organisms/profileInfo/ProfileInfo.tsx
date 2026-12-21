import WorkOutlineRoundedIcon from '@mui/icons-material/WorkOutlineRounded';
import { FC } from 'react';
import { useTranslation } from 'react-i18next';

import { ProfileType } from 'src/types';
import { contactUrl } from 'src/utils/validationForms';

import classes from './ProfileInfo.module.css';

import { contactFields } from './contactFields';

const ProfileInfo: FC<{ profile: ProfileType }> = ({ profile }) => {
  const { t } = useTranslation();
  const { aboutMe, contacts, lookingForAJob, lookingForAJobDescription } =
    profile;
  const links = contactFields.filter(({ key }) => contacts[key]?.trim());

  return (
    <aside className={classes.info}>
      <h2>{t('profile.about')}</h2>
      {aboutMe && <p>{aboutMe}</p>}
      <div className={classes.job}>
        <WorkOutlineRoundedIcon fontSize="small" />
        <div>
          {t(lookingForAJob ? 'profile.looking' : 'profile.notLooking')}
          {lookingForAJob && lookingForAJobDescription && (
            <p>{lookingForAJobDescription}</p>
          )}
        </div>
      </div>
      {links.length > 0 && (
        <section className={classes.links}>
          <h2>{t('settings.links')}</h2>
          {links.map(({ key, icon }) => {
            const value = contacts[key]?.trim() ?? '';
            const href = contactUrl(value);

            return (
              <div className={classes.contact} key={key}>
                {icon}
                {href ? (
                  <a href={href} target="_blank" rel="noopener noreferrer">
                    {value.replace(/^https?:\/\//i, '')}
                  </a>
                ) : (
                  <span>{value}</span>
                )}
              </div>
            );
          })}
        </section>
      )}
    </aside>
  );
};

export default ProfileInfo;
