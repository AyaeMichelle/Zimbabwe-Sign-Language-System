// src/redux/reducer/signReducer.js
import {
  ADD_SIGN_DATA_REQ,
  ADD_SIGN_DATA_SUCCESS,
  ADD_SIGN_DATA_FAIL,
  GET_SIGN_DATA_REQ,
  GET_SIGN_DATA_SUCCESS,
  GET_SIGN_DATA_FAIL,
  GET_TOP_USERS_REQ,
  GET_TOP_USERS_SUCCESS,
  GET_TOP_USERS_FAIL,
} from "../redux/action-types";

const initialState = {
  signDataList: [],
  loading: false,
  error: null,
};

export const SignReducer = (state = initialState, action) => {
  switch (action.type) {
    case ADD_SIGN_DATA_REQ:
    case GET_SIGN_DATA_REQ:
      return { ...state, loading: true, error: null };

    case ADD_SIGN_DATA_SUCCESS:
      return { ...state, loading: false };

    case GET_SIGN_DATA_SUCCESS:
      return {
        ...state,
        loading: false,
        signDataList: action.payload,
      };

    case ADD_SIGN_DATA_FAIL:
    case GET_SIGN_DATA_FAIL:
      return { ...state, loading: false, error: action.payload };

    default:
      return state;
  }
};

export const TopSignUsersReducer = (
  state = { loading: false, topUsers: [], error: null },
  action
) => {
  switch (action.type) {
    case GET_TOP_USERS_REQ:
      return { ...state, loading: true };

    case GET_TOP_USERS_SUCCESS:
      return { ...state, loading: false, topUsers: action.payload };

    case GET_TOP_USERS_FAIL:
      return { ...state, loading: false, error: action.payload };

    default:
      return state;
  }
};
