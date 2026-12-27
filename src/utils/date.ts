import { MessageType, SeparateMessagesType } from 'src/types';

export const convertDate = (date: string) => {
  const local = new Date(date);
  const day = String(local.getDate()).padStart(2, '0');
  const month = String(local.getMonth() + 1).padStart(2, '0');
  return `${day}.${month}.${local.getFullYear()}`;
};

export const convertDateInTime = (dateString: string) => {
  const date = new Date(dateString);
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();
  return `${hours < 10 ? '0' + hours : hours}:${
    minutes < 10 ? '0' + minutes : minutes
  }:${seconds < 10 ? '0' + seconds : seconds}`;
};

export const separateByDate = (messages: MessageType[]) => {
  const separatedMessages: SeparateMessagesType = {};
  messages.forEach((message) => {
    const date = convertDate(message.addedAt);
    if (!separatedMessages[date]) {
      separatedMessages[date] = [];
    }
    separatedMessages[date].push(message);
  });
  return separatedMessages;
};
