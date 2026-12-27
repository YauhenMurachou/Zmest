import { FC, useState } from 'react';

import DialogModal from 'src/components/common/molecules/dialogModal/DialogModal';
import { UserType } from 'src/types';

import MessageToast from './MessageToast';

type Props = {
  companion?: UserType;
  onClose: () => void;
};

const DialogModalWrapper: FC<Props> = ({ companion, onClose }) => {
  const [sentTo, setSentTo] = useState<UserType>();

  if (companion) {
    return (
      <DialogModal
        key={companion.id}
        companion={companion}
        handleClose={() => {
          setSentTo(undefined);
          onClose();
        }}
        onSent={() => {
          setSentTo(companion);
          onClose();
        }}
      />
    );
  }
  if (!sentTo) {
    return null;
  }

  return (
    <MessageToast recipient={sentTo} onClose={() => setSentTo(undefined)} />
  );
};

export default DialogModalWrapper;
