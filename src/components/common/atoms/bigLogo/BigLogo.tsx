import { FC } from 'react';

import classes from './BigLogo.module.css';

const BigLogo: FC = () => (
  <span className={classes.logo}>
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path
        d="M2 14C2 6 8 2 17 2h7c9 0 14 5 14 14v4c0 9-5 14-14 14h-8l-9 5v-8c-3-2-5-6-5-11Z"
        fill="currentColor"
      />
      <path
        d="M13 11.5h14l-14 13h14"
        stroke="var(--logo-letter, white)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
    Zmest
  </span>
);

export default BigLogo;
