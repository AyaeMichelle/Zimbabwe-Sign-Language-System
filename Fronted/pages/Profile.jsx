import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { auth, db } from "../firebase";
import { updateProfile, updateEmail, reauthenticateWithCredential, EmailAuthProvider, updatePassword } from "firebase/auth";
import { doc, updateDoc } from "firebase/firestore";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";

export default function Profile() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // 🔹 Read user from Redux
  const user = useSelector((state) => state.auth.user);

  const [editMode, setEditMode] = useState(false);
  const [name, setName] = useState(user?.username || user?.name || ""); // fallback for SignUp
  const [email, setEmail] = useState(user?.email || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // Redirect if not logged in
  useEffect(() => {
    if (!user) {
      navigate("/login");
    }
  }, [user, navigate]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Re-authenticate if changing password
      if (newPassword) {
        if (newPassword !== confirmPassword) {
          toast.error("Passwords do not match!");
          setLoading(false);
          return;
        }
        const credential = EmailAuthProvider.credential(auth.currentUser.email, currentPassword);
        await reauthenticateWithCredential(auth.currentUser, credential);
        await updatePassword(auth.currentUser, newPassword);
      }

      // Update Firebase Auth profile
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: name });
        if (email !== user.email) await updateEmail(auth.currentUser, email);
      }

      // Update Firestore document
      await updateDoc(doc(db, "users", user.uid), {
        username: name,
        email: email,
      });

      // Update Redux & Cookie
      const updatedProfile = { ...user, username: name, email: email };
      dispatch({ type: "LOAD_PROF", payload: updatedProfile });
      document.cookie = `sign-language-ai-user=${JSON.stringify(updatedProfile)};path=/;max-age=${2 * 24 * 60 * 60}`;

      toast.success("Profile updated successfully!");
      setEditMode(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      console.error("Profile update error:", error);
      toast.error(error.message);
    }

    setLoading(false);
  };

  if (!user) return null; // still waits until Redux has user

  return (
    <div className="flex min-h-screen bg-[#f3f8f3]">
      {/* Left: Logo */}
      <div className="hidden md:block w-2/5">
        <img src="/logo.png" alt="Profile Visual" className="w-full h-full object-cover" />
      </div>

      {/* Right: Profile Info */}
      <div className="w-full md:w-3/5 flex flex-col justify-center px-8 md:px-20 py-16">
        <h1 className="text-5xl font-bold text-white mb-6">Profile Information</h1>

        {!editMode ? (
          <div className="space-y-6 p-8 rounded-3xl ">
            <p>
              <span className="text-white font-semibold">Full Name: </span>
              {user.username || user.name}
            </p>
            <p>
              <span className="text-white font-semibold">Email: </span>
              {user.email}
            </p>
            <button
              onClick={() => setEditMode(true)}
              className="mt-6 w-full bg-primary hover:bg-secondary py-3 rounded-md font-semibold text-black transition"
            >
              Edit Profile
            </button>
          </div>
        ) : (
          <form onSubmit={handleUpdate} className="space-y-5 p-8 rounded-3xl ">
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full border border-gray-400 p-3 rounded-md text-lg focus:outline-none focus:ring-2 focus:ring-primary text-gray-900 placeholder-gray-500"
            />
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full border border-gray-400 p-3 rounded-md text-lg focus:outline-none focus:ring-2 focus:ring-primary text-gray-900 placeholder-gray-500"
            />
            <input
              type="password"
              placeholder="Current Password (required for changing password)"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full border border-gray-400 p-3 rounded-md text-lg focus:outline-none focus:ring-2 focus:ring-primary text-gray-900 placeholder-gray-500"
            />
            <input
              type="password"
              placeholder="New Password (leave blank to keep current)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full border border-gray-400 p-3 rounded-md text-lg focus:outline-none focus:ring-2 focus:ring-primary text-gray-900 placeholder-gray-500"
            />
            <input
              type="password"
              placeholder="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full border border-gray-400 p-3 rounded-md text-lg focus:outline-none focus:ring-2 focus:ring-primary text-gray-900 placeholder-gray-500"
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:bg-secondary py-3 rounded-md font-semibold text-black transition"
            >
              {loading ? "Updating..." : "Save Changes"}
            </button>

            <button
              type="button"
              onClick={() => setEditMode(false)}
              className="w-full bg-red-600 hover:bg-red-700 py-3 rounded-md font-semibold text-black transition"
            >
              Cancel
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
