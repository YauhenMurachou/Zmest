import { ApiResponse, ResultCodeEnum, dialogsAPI } from 'src/api/api';
import { Dialog, MessageType, MessagesListType } from 'src/types';

export const messagesPageSize = 20;

const unwrap = <T>(result: ApiResponse<T>) => {
  if (result.resultCode !== ResultCodeEnum.Success || !result.data) {
    throw new Error('Dialog request failed');
  }
  return result.data;
};

export const dialogsApi = {
  async getAllDialogs(): Promise<Dialog[]> {
    const response = await dialogsAPI.getAllDialogs();
    // The API can serialize a missing last message as the string "null".
    return unwrap(response.data).items.map((dialog) => ({
      ...dialog,
      lastMessage: dialog.lastMessageAddedAt ? dialog.lastMessage : null,
    }));
  },

  async getMessagesList(
    userId: number,
    page = 1,
    count = messagesPageSize
  ): Promise<MessagesListType> {
    const response = await dialogsAPI.getMessages(userId, page, count);
    return unwrap(response.data);
  },

  async sendMessage(userId: number, body: string): Promise<MessageType> {
    const response = await dialogsAPI.sendMessage(userId, { body });
    return { ...unwrap(response.data), viewed: false };
  },

  async deleteMessage(messageId: number) {
    const response = await dialogsAPI.deleteMessage(messageId);
    unwrap(response.data);
  },

  async getNewMessagesCount() {
    const response = await dialogsAPI.getNewMessagesCount();
    return unwrap(response.data).items;
  },
};
