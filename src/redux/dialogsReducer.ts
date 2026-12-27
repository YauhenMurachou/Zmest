import { PayloadAction, createAction, createSlice } from '@reduxjs/toolkit';

import { NewMessagesCount } from 'src/api/api';
import { dialogsApi, messagesPageSize } from 'src/api/dialogsApi';
import { CommonActionTypes, CommonThunkType } from 'src/redux/redux-store';
import { Dialog, MessageType, MessagesListType } from 'src/types';

type Status = 'idle' | 'loading' | 'ready' | 'error';
type PageRequest = { userId: number; page: number };

export type ThreadMessages = MessagesListType & { loadedThrough: number };

type DialogsState = {
  dialogs: Dialog[];
  unlistedUnread: number;
  listStatus: Status;
  thread:
    | (PageRequest & {
        status: Status;
        messages: ThreadMessages | null;
      })
    | null;
};

const initialState: DialogsState = {
  dialogs: [],
  unlistedUnread: 0,
  listStatus: 'idle',
  thread: null,
};

export const refreshUnreadCounts = createAction('dialogs/refreshUnreadCounts');

const dialogsSlice = createSlice({
  name: 'dialogs',
  initialState,
  reducers: {
    getDialogsAction(state) {
      state.listStatus = 'loading';
    },
    allDialogsGet(state, action: PayloadAction<Dialog[]>) {
      state.dialogs = action.payload;
      state.unlistedUnread = 0;
      state.listStatus = 'ready';
    },
    unreadCountsReceived(
      state,
      { payload }: PayloadAction<NewMessagesCount[]>
    ) {
      const counts = new Map(
        payload.map(({ userId, newMessages }) => [userId, newMessages])
      );
      for (const dialog of state.dialogs) {
        dialog.newMessages = counts.get(dialog.userId) ?? 0;
        counts.delete(dialog.userId);
      }
      // The sidebar can load before the inbox, or hear from a new companion.
      state.unlistedUnread = Array.from(counts.values()).reduce(
        (sum, count) => sum + count,
        0
      );
    },
    dialogsFailed(state) {
      state.listStatus = 'error';
    },
    getMessagesListAction(state, { payload }: PayloadAction<PageRequest>) {
      const current = state.thread;
      state.thread = {
        ...payload,
        status: 'loading',
        messages: current?.userId === payload.userId ? current.messages : null,
      };
    },
    messagesListGet(
      state,
      { payload }: PayloadAction<PageRequest & MessagesListType>
    ) {
      const { userId, page, items, totalCount } = payload;
      const thread = state.thread;
      if (thread?.userId !== userId || thread.page !== page) {
        return;
      }

      // Each page is chronological, starting with the most recent page.
      // Sends between requests can shift a message onto both pages.
      const current = page === 1 ? [] : thread.messages?.items ?? [];
      const existing = new Set(current.map((message) => message.id));
      thread.messages = {
        items: [
          ...items.filter((message) => !existing.has(message.id)),
          ...current,
        ],
        totalCount,
        // New arrivals can shift a page and make its first items overlap.
        // Track the server offset independently of the deduplicated item count.
        loadedThrough: Math.min(totalCount, page * messagesPageSize),
      };
      thread.status = 'ready';
      const dialog = state.dialogs.find((item) => item.userId === userId);
      if (dialog) {
        dialog.newMessages = 0;
        if (page === 1) {
          const latest = items[items.length - 1];
          dialog.lastMessage = latest?.body ?? null;
          dialog.lastMessageAddedAt = latest?.addedAt ?? null;
        }
      }
    },
    messagesFailed(state, { payload }: PayloadAction<PageRequest>) {
      if (
        state.thread?.userId === payload.userId &&
        state.thread.page === payload.page
      ) {
        state.thread.status = 'error';
      }
    },
    messagesListCleared(state) {
      state.thread = null;
    },
    messageAdded(state, { payload }: PayloadAction<MessageType>) {
      const { recipientId } = payload;
      const thread = state.thread;
      if (
        thread?.userId === recipientId &&
        thread.messages &&
        !thread.messages.items.some((message) => message.id === payload.id)
      ) {
        thread.messages.items.push(payload);
        thread.messages.totalCount++;
        thread.messages.loadedThrough++;
      }
      const index = state.dialogs.findIndex(
        (dialog) => dialog.userId === recipientId
      );
      if (index >= 0) {
        const [dialog] = state.dialogs.splice(index, 1);
        state.dialogs.unshift({
          ...dialog,
          lastMessage: payload.body,
          lastMessageAddedAt: payload.addedAt,
        });
      }
    },
    messageRemoved(state, { payload }: PayloadAction<number>) {
      const messages = state.thread?.messages;
      if (!messages) {
        return;
      }
      const index = messages.items.findIndex(
        (message) => message.id === payload
      );
      if (index >= 0) {
        messages.items.splice(index, 1);
        messages.totalCount--;
        messages.loadedThrough--;
      }
    },
  },
});

export const {
  getDialogsAction,
  allDialogsGet,
  unreadCountsReceived,
  dialogsFailed,
  getMessagesListAction,
  messagesListGet,
  messagesFailed,
  messagesListCleared,
  messageAdded,
  messageRemoved,
} = dialogsSlice.actions;

type DialogActions = CommonActionTypes<typeof dialogsSlice.actions>;

export const sendDialogMessage =
  (userId: number, body: string): CommonThunkType<DialogActions> =>
  async (dispatch, getState) => {
    const message = await dialogsApi.sendMessage(userId, body);
    if (getState().auth.userId !== message.senderId) {
      return;
    }
    dispatch(messageAdded(message));
    const { dialogs, listStatus } = getState().dialogs;
    if (
      listStatus === 'loading' ||
      !dialogs.some((item) => item.userId === userId)
    ) {
      dispatch(getDialogsAction());
    }
  };

export const deleteDialogMessage =
  (messageId: number): CommonThunkType<DialogActions> =>
  async (dispatch, getState) => {
    const { userId } = getState().auth;
    await dialogsApi.deleteMessage(messageId);
    if (getState().auth.userId === userId) {
      dispatch(messageRemoved(messageId));
      dispatch(getDialogsAction());
    }
  };

export default dialogsSlice.reducer;
