// src/pages/Login.jsx
import React, { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "../firebase";
import { doc, getDoc } from "firebase/firestore";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "react-toastify";
import Cookies from "js-cookie";
import { AiFillEye, AiFillEyeInvisible } from "react-icons/ai";
import { useDispatch } from "react-redux";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const token = await userCredential.user.getIdToken();

      // Get full profile from Firestore
      const snap = await getDoc(doc(db, "users", userCredential.user.uid));
      const userData = snap.data();

      const profile = {
        uid: userCredential.user.uid,
        username: userData.username || "",
        email: userData.email || "",
        photoURL: userCredential.user.photoURL || "",
        isAdmin: userData.isAdmin || false,
      };

      // Save cookies
      Cookies.set("sign-language-ai-access-token", token, { expires: 2 });
      Cookies.set("sign-language-ai-user", JSON.stringify(profile), { expires: 2 });

      // Redux
      dispatch({ type: "LOGIN_SUCCESS", payload: token });
      dispatch({ type: "LOAD_PROF", payload: profile });

      toast.success("Logged in successfully!");

      // Redirect based on role
      if (profile.isAdmin) {
        navigate("/admin-dashboard");
      } else {
        navigate("/detect"); // or "/detect" if you want
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#f3f8f3]">
      <div className="hidden md:block w-2/5">
        <img src="/logo.png" alt="Login Visual" className="w-full h-full object-cover" />
      </div>

      <div className="w-full md:w-3/5 flex flex-col justify-center px-8 md:px-20 py-16">
        <h1 className="text-5xl font-bold text-white mb-4">Log In</h1>
        <form onSubmit={handleLogin} className="space-y-5 w-full max-w-md">
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full border border-gray-400 p-3 rounded-md text-lg focus:outline-none focus:ring-2 focus:ring-yellow-700 text-gray-900 placeholder-gray-500"
          />
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full border border-gray-400 p-3 rounded-md text-lg focus:outline-none focus:ring-2 focus:ring-yellow-700 text-gray-900 placeholder-gray-500"
            />
            <span
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-3 text-gray-500 cursor-pointer text-xl"
            >
              {showPassword ? <AiFillEyeInvisible /> : <AiFillEye />}
            </span>
          </div>

          <p className="text-center text-base">
            Don’t have an account?{" "}
            <Link to="/signup" className="text-primary font-medium hover:underline">
              Sign Up
            </Link>
          </p>

          <button
            type="submit"
            className="w-full bg-primary hover:bg-secondary text-black py-3 rounded-md font-semibold text-lg transition duration-200"
          >
            LOG IN
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
