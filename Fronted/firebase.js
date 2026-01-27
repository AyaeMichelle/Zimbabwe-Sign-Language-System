// src/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyCimiFDmOpsPVwN1idOs_8zt408zWra0XE",
  authDomain: "zimbabwe-sign-language-d4bdc.firebaseapp.com",
  projectId: "zimbabwe-sign-language-d4bdc",
  storageBucket: "zimbabwe-sign-language-d4bdc.firebasestorage.app",
  messagingSenderId: "955957208363",
  appId: "1:955957208363:web:2ae709b15481b7d850116e",
  measurementId: "G-6BCESBKGV0"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

export const auth = getAuth(app);
export const db = getFirestore(app);
