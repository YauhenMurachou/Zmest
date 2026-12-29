import { ApiResponse, ResultCodeEnum, api } from 'src/api/api';
import { ChatMessage, ChatStatus } from 'src/types';

type ChatHandlers = {
  onStatus: (status: ChatStatus) => void;
  onHistory: (messages: ChatMessage[]) => void;
  onMessage: (message: ChatMessage) => void;
};

export const chatHistoryLimit = 100;
export const chatMessageLimit = 2000;
const connectionTimeout = 10000;
const reconnectDelay = 3000;

const getSocketUrl = () => {
  const url = new URL(
    '/api/chat',
    process.env.REACT_APP_API_URL || 'http://localhost:3000'
  );
  if (url.protocol === 'https:') {
    url.protocol = 'wss:';
  } else if (
    process.env.NODE_ENV !== 'production' &&
    url.protocol === 'http:' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  ) {
    url.protocol = 'ws:';
  } else {
    throw new Error('Chat requires a secure API origin');
  }
  return url.href;
};

const isId = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

const readMessage = (value: unknown): ChatMessage | undefined => {
  if (
    !value ||
    typeof value !== 'object' ||
    !('id' in value) ||
    !isId(value.id) ||
    !('userId' in value) ||
    !isId(value.userId) ||
    !('userName' in value) ||
    typeof value.userName !== 'string' ||
    value.userName.length > 100 ||
    !('message' in value) ||
    typeof value.message !== 'string' ||
    !value.message.trim() ||
    value.message.length > chatMessageLimit ||
    !('photo' in value) ||
    (value.photo !== null && typeof value.photo !== 'string')
  ) {
    return;
  }
  // Avatars are small WebP data URLs produced by the API. Never load a
  // third-party URL supplied in a chat frame.
  const { id, userId, userName, message, photo } = value;
  const createdAt = 'createdAt' in value ? value.createdAt : undefined;
  return {
    id,
    userId,
    userName,
    message,
    photo:
      photo &&
      photo.length < 65536 &&
      /^data:image\/webp;base64,[a-zA-Z0-9+/]+=*$/.test(photo)
        ? photo
        : null,
    createdAt:
      typeof createdAt === 'string' && Number.isFinite(Date.parse(createdAt))
        ? createdAt
        : undefined,
  };
};

let disconnect: (() => void) | undefined;

const start = (handlers: ChatHandlers) => {
  disconnect?.();
  handlers.onStatus('pending');
  const controller = new AbortController();
  const { signal } = controller;
  let socket: WebSocket | undefined;
  let ready = false;
  let deadline: number | undefined;

  const close = () => {
    window.clearTimeout(deadline);
    controller.abort();
    if (socket) {
      socket.onopen = socket.onmessage = socket.onerror = socket.onclose = null;
      socket.close();
    }
  };
  disconnect = close;

  function fail() {
    if (signal.aborted) {
      return;
    }
    close();
    // Recover once after a live connection drops. Failed handshakes need a manual retry.
    if (ready) {
      const retry = window.setTimeout(() => start(handlers), reconnectDelay);
      disconnect = () => window.clearTimeout(retry);
    }
    handlers.onStatus('error');
  }

  const receive = (event: MessageEvent<unknown>) => {
    if (signal.aborted) {
      return;
    }
    let frame: unknown;
    try {
      frame = JSON.parse(String(event.data));
    } catch {
      fail();
      return;
    }
    if (typeof frame !== 'object' || !frame || !('type' in frame)) {
      fail();
      return;
    }
    if (
      !ready &&
      frame.type === 'history' &&
      'messages' in frame &&
      Array.isArray(frame.messages) &&
      frame.messages.length <= chatHistoryLimit
    ) {
      const messages = new Map<number, ChatMessage>();
      for (const entry of frame.messages) {
        const message = readMessage(entry);
        if (!message) {
          fail();
          return;
        }
        messages.set(message.id, message);
      }
      window.clearTimeout(deadline);
      ready = true;
      handlers.onHistory(
        Array.from(messages.values()).sort((a, b) => a.id - b.id)
      );
      return;
    }
    if (ready && frame.type === 'message' && 'message' in frame) {
      const message = readMessage(frame.message);
      if (message) {
        handlers.onMessage(message);
        return;
      }
    }
    fail();
  };

  const connect = async () => {
    const url = getSocketUrl();
    const { data } = await api.post<ApiResponse<{ ticket: string }>>(
      '/chat/ticket',
      undefined,
      { signal }
    );
    if (signal.aborted) {
      return;
    }
    const ticket = data?.data?.ticket;
    if (
      data?.resultCode !== ResultCodeEnum.Success ||
      typeof ticket !== 'string' ||
      !ticket.trim()
    ) {
      fail();
      return;
    }
    // The ticket request may have to wake the API. Only time the socket handshake here.
    deadline = window.setTimeout(fail, connectionTimeout);
    const channel = new WebSocket(url);
    socket = channel;
    channel.onopen = () => {
      if (!signal.aborted) {
        channel.send(ticket);
      }
    };
    channel.onmessage = receive;
    channel.onclose = channel.onerror = fail;
  };
  connect().catch(fail);
};

export const chatApi = {
  start,
  stop() {
    disconnect?.();
    disconnect = undefined;
  },
  async send(message: string) {
    const { data } = await api.post<ApiResponse<{ id: number }>>(
      '/chat/messages',
      { message },
      { timeout: connectionTimeout }
    );
    if (data?.resultCode !== ResultCodeEnum.Success || !isId(data.data?.id)) {
      throw new Error('Chat message was not saved');
    }
  },
};
