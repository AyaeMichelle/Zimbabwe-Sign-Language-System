import React, { useState } from "react";
import { db, auth } from "../firebase"; // import auth and db
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

const FeedbackModal = ({ isOpen, onClose }) => {
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!feedback) return;

    if (!auth.currentUser) {
      alert("You must be logged in to send feedback.");
      return;
    }

    setLoading(true);

    try {
      const user = auth.currentUser;

      await addDoc(collection(db, "feedbacks"), {
        feedback,
        uid: user.uid,
        email: user.email || null,
        createdAt: serverTimestamp(),
      });

      alert("Thank you for your feedback!");
      setFeedback("");
      onClose();
    } catch (error) {
      console.error("Error submitting feedback:", error);
      alert("Failed to send feedback. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white dark:bg-gray-900 p-6 rounded-lg w-96">
        <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Send Feedback</h2>
        <form onSubmit={handleSubmit}>
          <textarea
            className="w-full p-2 border border-gray-300 rounded mb-4 text-gray-900 dark:text-white dark:bg-gray-800"
            placeholder="Write your feedback here..."
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            rows={5}
            required
            disabled={loading}
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded bg-gray-300 hover:bg-gray-400 text-gray-800"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-primary hover:brightness-110 text-black"
              disabled={loading}
            >
              {loading ? "Sending..." : "Send"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FeedbackModal;
