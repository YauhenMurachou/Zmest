import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import { useTranslation } from 'react-i18next';

export const useTranslateData = () => {
  const { i18n } = useTranslation();
  const navBarData = [
    {
      path: '',
      icon: <PersonOutlineIcon />,
      text: i18n.t('navbar.profile'),
    },
    {
      path: '/Dialogs',
      icon: <MailOutlineIcon />,
      text: i18n.t('navbar.dialogs'),
    },
    {
      path: '/Settings',
      icon: <SettingsOutlinedIcon />,
      text: i18n.t('navbar.settings'),
    },
    {
      path: '/Users',
      icon: <PeopleOutlineIcon />,
      text: i18n.t('navbar.users'),
    },
    {
      path: '/Friends',
      icon: <FavoriteBorderIcon />,
      text: i18n.t('navbar.friends'),
    },
    {
      path: '/Chat',
      icon: <ChatBubbleOutlineIcon />,
      text: i18n.t('navbar.chat'),
    },
  ];
  const deletedNotify = i18n.t('chat.deletedMessage');

  return { navBarData, deletedNotify };
};
