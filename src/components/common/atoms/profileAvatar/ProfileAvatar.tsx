import { Avatar } from '@mui/material';
import { FC } from 'react';

type Props = {
  name: string;
  photo?: string | null;
  className: string;
};

const ProfileAvatar: FC<Props> = ({ name, photo, className }) => (
  <Avatar className={className} alt="" src={photo || undefined}>
    {name.trim().charAt(0).toUpperCase()}
  </Avatar>
);

export default ProfileAvatar;
