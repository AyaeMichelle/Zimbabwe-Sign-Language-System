// src/pages/AdminDashboard.jsx
import React, { useEffect, useState } from "react";
import { db } from "../firebase";
import { collection, getDocs, doc, deleteDoc, updateDoc } from "firebase/firestore";
import Spinner from "../components/Spinner";
import ChartComp from "../components/ChartComp";
import { toast } from "react-toastify";

const AdminDashboard = () => {
  const [users, setUsers] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        setLoading(true);
        const usersSnapshot = await getDocs(collection(db, "users"));
        const usersData = usersSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        const feedbacksSnapshot = await getDocs(collection(db, "feedbacks"));
        const feedbacksData = feedbacksSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        setUsers(usersData);
        setFeedbacks(feedbacksData);
      } catch (error) {
        console.error("Error fetching admin data:", error);
        toast.error("Failed to fetch admin data. Check permissions.");
      } finally {
        setLoading(false);
      }
    };

    fetchAdminData();
  }, []);

  const handleDeleteUser = async (userId) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;

    try {
      await deleteDoc(doc(db, "users", userId));
      setUsers(users.filter((u) => u.id !== userId));
      toast.success("User deleted successfully");
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete user");
    }
  };

  const handleToggleAdmin = async (user) => {
    try {
      const userRef = doc(db, "users", user.id);
      await updateDoc(userRef, { isAdmin: !user.isAdmin });
      setUsers(
        users.map((u) => (u.id === user.id ? { ...u, isAdmin: !u.isAdmin } : u))
      );
      toast.success(`Admin role updated for ${user.username}`);
    } catch (error) {
      console.error(error);
      toast.error("Failed to update admin role");
    }
  };

  if (loading) return <Spinner />;

  // Top 3 performers
  const top3Performers = [...users]
    .sort((a, b) => (b.totalSigns || 0) - (a.totalSigns || 0))
    .slice(0, 3);

  return (
    <div className="p-6 space-y-10">
      <h1 className="text-3xl font-bold text-primary mb-6">Admin Dashboard</h1>

      {/* Single Row: 2 Columns */}
      <div className="flex gap-6">
        {/* Left column: All Signs Detected (80%) */}
        <div className="w-[80%] bg-gray-800 p-6 rounded-lg">
          <h2 className="text-xl font-bold mb-4 text-white">All Signs Detected</h2>
          <ChartComp
            signDataList={users.map((u) => ({
              SignDetected: u.username,
              count: u.totalSigns || 0,
            }))}
            quote="Keep motivating your users!"
          />
        </div>

        {/* Right column: Top Performers (30%) */}
        <div className="w-[30%] bg-gray-800 p-6 rounded-lg ">
          <h2 className="text-xl font-bold mb-4 text-white">Top 3 Performers</h2>
          <table className="w-full border-collapse border border-gray-700 text-white">
            <thead className="bg-gray-900">
              <tr>
                <th className="border border-gray-600 p-2">Pos</th>
                <th className="border border-gray-600 p-2">Username</th>
                <th className="border border-gray-600 p-2">Badge</th>
              </tr>
            </thead>
            <tbody>
              {top3Performers.map((user, index) => {
                let badgeImg = null;
                if (index === 0) badgeImg = "/gold.png";
                else if (index === 1) badgeImg = "/silver.png";
                else if (index === 2) badgeImg = "/bronze.png";

                return (
                  <tr key={user.id} className="even:bg-gray-900 odd:bg-gray-800">
                    <td className="border border-gray-600 p-2">{index + 1}</td>
                    <td className="border border-gray-600 p-2">{user.username}</td>
                    <td className="border border-gray-600 p-2">
                      {badgeImg && (
                        <img
                          src={badgeImg}
                          alt={`${user.username} badge`}
                          className="w-6 h-6 mx-auto"
                        />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Management Table */}
      <div className="bg-gray-800 p-6 rounded-lg shadow-lg">
        <h2 className="text-xl font-bold mb-4 text-white">User Management</h2>
        <table className="w-full border-collapse border border-gray-700 text-white">
          <thead className="bg-gray-900">
            <tr>
              <th className="border border-gray-600 p-2">Email / ID</th>
              <th className="border border-gray-600 p-2">Total Signs</th>
              <th className="border border-gray-600 p-2">Admin</th>
              <th className="border border-gray-600 p-2">Feedback</th>
              <th className="border border-gray-600 p-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => {
              const userFeedbacks = feedbacks.filter((f) => f.uid === user.id);
              return (
                <tr key={user.id} className="even:bg-gray-900 odd:bg-gray-800">
                  <td className="border border-gray-600 p-2">{user.email || user.id}</td>
                  <td className="border border-gray-600 p-2">{user.totalSigns || 0}</td>
                  <td className="border border-gray-600 p-2">
                    <button
                      onClick={() => handleToggleAdmin(user)}
                      className={`px-3 py-1 rounded ${user.isAdmin ? "bg-green-600" : "bg-gray-600"} hover:opacity-80 transition`}
                    >
                      {user.isAdmin ? "Admin" : "User"}
                    </button>
                  </td>
                  <td className="border border-gray-600 p-2">
                    {userFeedbacks.length > 0 ? (
                      <ul className="list-disc ml-4">
                        {userFeedbacks.map((f) => (
                          <li key={f.id}>{f.feedback}</li>
                        ))}
                      </ul>
                    ) : (
                      "No Feedback"
                    )}
                  </td>
                  <td className="border border-gray-600 p-2">
                    <button
                      onClick={() => handleDeleteUser(user.id)}
                      className="bg-red-600 px-3 py-1 rounded hover:opacity-80 transition"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminDashboard;
