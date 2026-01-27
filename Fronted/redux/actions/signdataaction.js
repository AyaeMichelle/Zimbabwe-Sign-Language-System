// src/redux/actions/signdataaction.js
import { db, auth } from "../../firebase";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  increment,
} from "firebase/firestore";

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
} from "../action-types";

// SAVE SIGN (Option A)
export const addSignData = (signName) => async (dispatch) => {
  try {
    dispatch({ type: ADD_SIGN_DATA_REQ });

    const user = auth.currentUser;
    if (!user) throw new Error("User not logged in");

    const signDocRef = doc(db, "users", user.uid, "signData", signName);
    const userDocRef = doc(db, "users", user.uid);

    const signSnap = await getDoc(signDocRef);

    if (!signSnap.exists()) {
      await setDoc(signDocRef, {
        SignDetected: signName,
        count: 1,
      });
    } else {
      await updateDoc(signDocRef, {
        count: increment(1),
      });
    }

    // Update leaderboard total
    await updateDoc(userDocRef, {
      totalSigns: increment(1),
    }).catch(async () => {
      // If user document doesn't exist, create it
      await setDoc(userDocRef, {
        username: user.displayName || "Anonymous",
        totalSigns: 1,
      });
    });

    dispatch({ type: ADD_SIGN_DATA_SUCCESS });
  } catch (err) {
    dispatch({ type: ADD_SIGN_DATA_FAIL, payload: err.message });
    console.log("Error saving sign:", err);
  }
};

// GET SIGNS FOR USER
export const getSignData = () => async (dispatch) => {
  try {
    dispatch({ type: GET_SIGN_DATA_REQ });

    const user = auth.currentUser;
    if (!user) throw new Error("User not logged in");

    const signRef = collection(db, "users", user.uid, "signData");
    const snapshot = await getDocs(signRef);

    const signs = snapshot.docs.map((doc) => ({
      SignDetected: doc.id,
      ...doc.data(),
    }));

    dispatch({
      type: GET_SIGN_DATA_SUCCESS,
      payload: signs,
    });

  } catch (err) {
    dispatch({ type: GET_SIGN_DATA_FAIL, payload: err.message });
  }
};

// GET TOP 3 USERS
export const getTopUsers = () => async (dispatch) => {
  try {
    dispatch({ type: GET_TOP_USERS_REQ });

    const usersRef = collection(db, "users");
    const snapshot = await getDocs(usersRef);

    const users = snapshot.docs.map((doc) => ({
      username: doc.data().username,
      totalSigns: doc.data().totalSigns || 0,
    }));

    const topUsers = users
      .sort((a, b) => b.totalSigns - a.totalSigns)
      .slice(0, 3);

    dispatch({
      type: GET_TOP_USERS_SUCCESS,
      payload: topUsers,
    });

  } catch (err) {
    dispatch({ type: GET_TOP_USERS_FAIL, payload: err.message });
  }
};
