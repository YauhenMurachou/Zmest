import { chatApi } from 'src/api/chatApi';
import { CommonActionTypes, CommonThunkType } from 'src/redux/redux-store';
import { ChatMessage, ChatStatus } from 'src/types';
import { checkPageStatus } from 'src/utils/checkNotification';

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
  setDeleted: (id: number, deleted: boolean) =>
    ({ type: 'chat/setDeleted', id, deleted } as const),
};

type ChatActionsType = CommonActionTypes<typeof chatActions>;

export const chatReducer = (
  state = initialState,
  action: ChatActionsType
): ChatState => {
  switch (action.type) {
    case 'chat/historyReceived':
      return { messages: action.messages, status: 'ready' };
    case 'chat/messageReceived':
      return {
        ...state,
        messages: [...state.messages, action.message]
          .sort((a, b) => a.id - b.id)
          .slice(-100),
      };
    case 'chat/reset':
      return initialState;
    case 'chat/setStatus':
      return { ...state, status: action.status };
    case 'chat/setDeleted':
      return {
        ...state,
        messages: state.messages.map((message) =>
          message.id === action.id
            ? { ...message, deleted: action.deleted }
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
        dispatch(chatActions.messageReceived(message));
        if (
          message.userId !== getState().auth.userId &&
          !window.location.hash.toLowerCase().startsWith('#/chat') &&
          localStorage.getItem('isOffNotifications') === 'false'
        ) {
          checkPageStatus(
            message.message,
            message.userName,
            window.location.href,
            localStorage.getItem('isMuted') === 'true'
          );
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
