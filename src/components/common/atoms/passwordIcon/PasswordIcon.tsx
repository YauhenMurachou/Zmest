import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { IconButton, InputAdornment } from '@mui/material';
import { FC } from 'react';
import { useTranslation } from 'react-i18next';

type Props = {
  showPassword: boolean;
  onToggle: () => void;
};

const PasswordIcon: FC<Props> = ({ showPassword, onToggle }) => {
  const { t } = useTranslation();
  const Icon = showPassword
    ? VisibilityOffOutlinedIcon
    : VisibilityOutlinedIcon;

  return (
    <InputAdornment position="end">
      <IconButton
        type="button"
        aria-label={
          t(showPassword ? 'login.hidePassword' : 'login.showPassword') ?? ''
        }
        onClick={onToggle}
        onMouseDown={(event) => event.preventDefault()}
        edge="end"
      >
        <Icon fontSize="small" />
      </IconButton>
    </InputAdornment>
  );
};

export default PasswordIcon;
