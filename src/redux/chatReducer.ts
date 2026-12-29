import { chatApi, chatHistoryLimit } from 'src/api/chatApi';
import { receiveNotification } from 'src/notifications/messageNotifications';
import { CommonActionTypes, CommonThunkType } from 'src/redux/redux-store';
import { ChatMessage, ChatStatus } from 'src/types';

type ChatState = {
  messages: ChatMessage[];
  status: ChatStatus;
};

const initialState: ChatState = {
  messages: [],
  status: 'pending',
};

export const chatActions = {
  historyReceived: (messages: ChatMessage[]) =>
    ({ type: 'chat/historyReceived', messages } as const),
  messageReceived: (message: ChatMessage) =>
    ({ type: 'chat/messageReceived', message } as const),
  reset: () => ({ type: 'chat/reset' } as const),
  setStatus: (status: ChatStatus) =>
    ({ type: 'chat/setStatus', status } as const),
  setHidden: (id: number, hidden: boolean) =>
    ({ type: 'chat/setHidden', id, hidden } as const),
};

type ChatActionsType = CommonActionTypes<typeof chatActions>;

export const chatReducer = (
  state = initialState,
  action: ChatActionsType
): ChatState => {
  switch (action.type) {
    case 'chat/historyReceived': {
      const hidden = new Set(
        state.messages.filter((item) => item.hidden).map((item) => item.id)
      );
      const messages = action.messages.map((item) =>
        hidden.has(item.id) ? { ...item, hidden: true } : item
      );
      return { messages, status: 'ready' };
    }
    case 'chat/messageReceived':
      if (state.messages.some((item) => item.id === action.message.id)) {
        return state;
      }
      return {
        ...state,
        messages: [...state.messages, action.message]
          .sort((a, b) => a.id - b.id)
          .slice(-chatHistoryLimit),
      };
    case 'chat/reset':
      return initialState;
    case 'chat/setStatus':
      return { ...state, status: action.status };
    case 'chat/setHidden':
      return {
        ...state,
        messages: state.messages.map((message) =>
          message.id === action.id
            ? { ...message, hidden: action.hidden }
            : message
        ),
      };
    default:
      return state;
  }
};

export const startMessagesThunkCreator =
  (): CommonThunkType<ChatActionsType, void> => (dispatch, getState) => {
    chatApi.start({
      onStatus: (status) => dispatch(chatActions.setStatus(status)),
      onHistory: (messages) => dispatch(chatActions.historyReceived(messages)),
      onMessage: (message) => {
        const previous = getState().chat;
        dispatch(chatActions.messageReceived(message));
        const { userId } = getState().auth;
        if (
          previous !== getState().chat &&
          userId !== null &&
          message.userId !== userId
        ) {
          receiveNotification({ type: 'chat', id: message.id });
        }
      },
    });
  };

export const stopMessagesThunkCreator =
  (): CommonThunkType<ChatActionsType, void> => (dispatch) => {
    chatApi.stop();
    dispatch(chatActions.reset());
  };

export const sendMessageThunkCreator =
  (message: string): CommonThunkType<ChatActionsType> =>
  async (_dispatch, getState) => {
    if (getState().chat.status !== 'ready') {
      throw new Error('Chat is unavailable');
    }
    await chatApi.send(message);
  };
