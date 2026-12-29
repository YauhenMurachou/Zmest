import { getSessionToken } from 'src/api/sessionToken';
import { serverHealthQuery } from 'src/lib/react-query/hooks/useServerReady';
import { queryClient } from 'src/lib/react-query/queryClient';
import { setUserDataThunkCreator } from 'src/redux/authReducer';
import { CommonActionTypes, CommonThunkType } from 'src/redux/redux-store';

const INITIALIZED_SUCCESS = 'INITIALIZED_SUCCESS';
const CORSE_ERROR = 'CORSE_ERROR';

type InitialStateAppType = {
  isInitialized: boolean;
  isCorseError: boolean;
};

const initialState: InitialStateAppType = {
  isInitialized: false,
  isCorseError: false,
};

const actions = {
  initializedSuccessAction: () => ({
    type: INITIALIZED_SUCCESS,
  }),
  corseErrorAction: () => ({
    type: CORSE_ERROR,
  }),
};

type AppActionsType = CommonActionTypes<typeof actions>;

export const appReducer = (state = initialState, action: AppActionsType) => {
  switch (action.type) {
    case INITIALIZED_SUCCESS: {
      return {
        ...state,
        isInitialized: true,
      };
    }
    case CORSE_ERROR: {
      return {
        ...state,
        isCorseError: true,
      };
    }

    default:
      return state;
  }
};

export const initializedThunkCreator =
  (): CommonThunkType<AppActionsType> => async (dispatch) => {
    try {
      if (process.env.NODE_ENV === 'production' && getSessionToken()) {
        await queryClient.fetchQuery(serverHealthQuery);
      }
      await dispatch(setUserDataThunkCreator());
      dispatch(actions.initializedSuccessAction());
    } catch {
      dispatch(actions.corseErrorAction());
    }
  };
