import FacebookIcon from '@mui/icons-material/Facebook';
import GitHubIcon from '@mui/icons-material/GitHub';
import InstagramIcon from '@mui/icons-material/Instagram';
import LanguageIcon from '@mui/icons-material/Language';
import LinkRoundedIcon from '@mui/icons-material/LinkRounded';
import TwitterIcon from '@mui/icons-material/Twitter';
import YouTubeIcon from '@mui/icons-material/YouTube';

import classes from './ProfileInfo.module.css';

export const contactFields = [
  { key: 'website', icon: <LanguageIcon /> },
  { key: 'github', icon: <GitHubIcon htmlColor="#24292f" /> },
  { key: 'instagram', icon: <InstagramIcon htmlColor="#dc367e" /> },
  { key: 'facebook', icon: <FacebookIcon htmlColor="#1877f2" /> },
  { key: 'twitter', icon: <TwitterIcon htmlColor="#1da1f2" /> },
  { key: 'youtube', icon: <YouTubeIcon htmlColor="#e52119" /> },
  {
    key: 'vk',
    icon: (
      <span className={classes.vk} aria-hidden="true">
        VK
      </span>
    ),
  },
  { key: 'mainLink', icon: <LinkRoundedIcon /> },
] as const;
