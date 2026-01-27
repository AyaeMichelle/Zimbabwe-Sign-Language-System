// src/redux/actions/authaction.js
import { auth, db } from "../../firebase";
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import Cookies from "js-cookie";

import {
  LOAD_PROF,
  LOGIN_FAIL,
  LOGIN_REQ,
  LOGIN_SUCCESS,
  LOGOUT,
} from "../action-types";

export const login = () => async (dispatch) => {
  try {
    dispatch({ type: LOGIN_REQ });

    const provider = new GoogleAuthProvider();
    const res = await signInWithPopup(auth, provider);

    const accessToken = await res.user.getIdToken();

    // Fetch Firestore user doc
    const userRef = await getDoc(doc(db, "users", res.user.uid));
    const userData = userRef.exists()
      ? userRef.data()
      : {
          username: res.user.displayName,
          email: res.user.email,
          isAdmin: false,
        };

    const profile = {
      uid: res.user.uid,
      username: userData.username,
      email: userData.email,
      isAdmin: userData.isAdmin || false,
      photoURL: res.user.photoURL,
    };

    // Save to cookies
    Cookies.set("sign-language-ai-access-token", accessToken, { expires: 2 });
    Cookies.set("sign-language-ai-user", JSON.stringify(profile), {
      expires: 2,
    });

    dispatch({
      type: LOGIN_SUCCESS,
      payload: { accessToken, user: profile },
    });

    dispatch({ type: LOAD_PROF, payload: profile });
  } catch (error) {
    dispatch({ type: LOGIN_FAIL, payload: error.message });
  }
};

export const logout = () => async (dispatch) => {
  await signOut(auth);

  dispatch({ type: LOGOUT });

  Cookies.remove("sign-language-ai-access-token");
  Cookies.remove("sign-language-ai-user");
};
