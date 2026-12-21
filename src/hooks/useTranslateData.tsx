import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import ConnectWithoutContactIcon from '@mui/icons-material/ConnectWithoutContact';
import Diversity2Icon from '@mui/icons-material/Diversity2';
import FaceIcon from '@mui/icons-material/Face';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import PostAddIcon from '@mui/icons-material/PostAdd';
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
  const asideData = [
    {
      icon: <ConnectWithoutContactIcon />,
      text: i18n.t('aside.social'),
    },
    {
      icon: <PersonAddIcon />,
      text: i18n.t('aside.friend'),
    },
    {
      icon: <ChatBubbleOutlineIcon />,
      text: i18n.t('aside.private'),
    },
    {
      icon: <Diversity2Icon />,
      text: i18n.t('aside.chat'),
    },
    {
      icon: <FaceIcon />,
      text: i18n.t('aside.upload'),
    },
    {
      icon: <PostAddIcon />,
      text: i18n.t('aside.post'),
    },
  ];

  const deletedNotify = i18n.t('chat.deletedMessage');

  return { navBarData, asideData, deletedNotify };
};
