import React, { useState } from "react";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { auth, db } from "../firebase";
import { doc, setDoc } from "firebase/firestore";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "react-toastify";
import { AiFillEye, AiFillEyeInvisible } from "react-icons/ai";
import Cookies from "js-cookie";
import { useDispatch } from "react-redux";

const SignUp = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleSignUp = async (e) => {
    e.preventDefault();

    if (!/[A-Za-z]/.test(name)) {
      toast.error("Name must contain at least one letter!");
      return;
    }

    if (password.length < 6) {
      toast.error("Password must be at least 6 characters!");
      return;
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(auth.currentUser, { displayName: name });
      const token = await userCredential.user.getIdToken();

      // Firestore user doc
      await setDoc(doc(db, "users", userCredential.user.uid), {
        username: name,
        email,
        totalSigns: 0,
        createdAt: new Date(),
      });

      // User object
      const profile = {
        uid: userCredential.user.uid,
        username: name,
        email,
        photoURL: userCredential.user.photoURL || null,
      };

      // Save Redux & cookies
      dispatch({ type: "LOGIN_SUCCESS", payload: token });
      dispatch({ type: "LOAD_PROF", payload: profile });
      Cookies.set("sign-language-ai-access-token", token, { expires: 2 });
      Cookies.set("sign-language-ai-user", JSON.stringify(profile), { expires: 2 });

      toast.success("Account created successfully!");
      navigate("/detect"); // navigate directly
    } catch (error) {
      if (error.code === "auth/email-already-in-use") {
        toast.error("Email is already registered. Try logging in.");
      } else {
        toast.error(error.message);
      }
    }
  };

  return (
    <div className="flex min-h-screen bg-[#f3f8f3]">
      <div className="hidden md:block w-2/5">
        <img src="/logo.png" alt="Sign Up Visual" className="w-full h-full object-cover" />
      </div>
      <div className="w-full md:w-3/5 flex flex-col justify-center px-8 md:px-20 py-16">
        <h1 className="text-5xl font-bold text-white mb-4">Sign Up</h1>
        <form onSubmit={handleSignUp} className="space-y-5 w-full max-w-md">
          <input
            type="text"
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full border border-gray-400 p-3 rounded-md text-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 placeholder-gray-500"
          />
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
              className="w-full border border-gray-400 p-3 rounded-md text-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-gray-900 placeholder-gray-500"
            />
            <span
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-3 text-gray-500 cursor-pointer text-xl"
            >
              {showPassword ? <AiFillEyeInvisible /> : <AiFillEye />}
            </span>
          </div>
          <div className="text-center text-base">
            <p>
              Already have an account?{" "}
              <Link to="/login" className="text-primary font-medium hover:underline">
                Log In
              </Link>
            </p>
          </div>
          <button
            type="submit"
            className="w-full bg-primary hover:bg-secondary text-black py-3 rounded-md font-semibold text-lg transition duration-200"
          >
            SIGN UP
          </button>
        </form>
      </div>
    </div>
  );
};

export default SignUp;
