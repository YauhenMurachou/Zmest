export type UserType = {
  id: number;
  name: string;
  status?: string | null;
  photos: { small: string | null; large: string | null };
  followed: boolean;
};

export type ProfileType = {
  status?: string;
  userId: number | null;
  lookingForAJob: boolean;
  lookingForAJobDescription: string;
  fullName: string;
  aboutMe: string;
  contacts: ContactsType;
  photos: { small: string | null; large: string | null } | null;
};

export type SaveProfilePhoto = (file: File | null) => Promise<void>;

export type EditProfileType = Omit<ProfileType, 'userId' | 'photos' | 'status'>;

type ContactsType = {
  github: string | null;
  vk: string | null;
  facebook: string | null;
  instagram: string | null;
  twitter: string | null;
  website: string | null;
  youtube: string | null;
  mainLink: string | null;
};

export type Dialog = {
  id: number;
  userId: number;
  userName: string;
  lastMessage?: string | null;
  lastMessageAddedAt?: string | null;
  newMessages: number;
  photos: {
    small: string | null | undefined;
    large: string | null | undefined;
  };
};

export type MessageType = {
  id: number;
  body: string;
  addedAt: string;
  senderId: number;
  recipientId: number;
  viewed: boolean;
  spam?: boolean;
  deletedBy?: boolean;
};

export type MessagesListType = {
  items: MessageType[];
  totalCount: number;
};

export type ChatMessage = {
  userName: string;
  photo: string | null;
  message: string;
  userId: number;
  id: number;
  createdAt?: string;
  hidden?: boolean;
};

export type ChatStatus = 'pending' | 'ready' | 'error';

export type SeparateMessagesType = {
  [key: string]: MessageType[];
};
