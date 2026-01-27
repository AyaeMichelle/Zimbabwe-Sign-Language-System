import React, { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { useDispatch } from "react-redux";
import Cookies from "js-cookie";

import Header from "../components/Header";
import Footer from "../components/Footer";
import Home from "../pages/Home";
import Detect from "../pages/Detect";
import Login from "../pages/LogIn";
import SignUp from "../pages/SignUp";
import Dashboard from "../pages/Dashboard";
import AdminDashboard from "../pages/AdminDashboard";
import Profile from "../pages/Profile";
import PrivateRoute from "../components/PrivateRoute";
import { LOAD_PROF } from "../redux/action-types";

function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    const cookieUser = Cookies.get("sign-language-ai-user");
    const token = Cookies.get("sign-language-ai-access-token");

    if (cookieUser && token) {
      dispatch({ type: LOAD_PROF, payload: JSON.parse(cookieUser) });
      dispatch({ type: "LOGIN_SUCCESS", payload: token });
    }
  }, [dispatch]);

  return (
    <Router>
      <div className="flex flex-col min-h-screen bg-[#0a0e17] text-white">
        <Header />
        <main className="flex-grow flex justify-center items-center p-6">
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/detect" element={<Detect />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<SignUp />} />

            {/* Profile accessible to logged-in users */}
            <Route
              path="/profile"
              element={
                <PrivateRoute>
                  <Profile />
                </PrivateRoute>
              }
            />

            {/* User Dashboard */}
            <Route
              path="/dashboard"
              element={
                <PrivateRoute adminOnly={false}>
                  <Dashboard />
                </PrivateRoute>
              }
            />

            {/* Admin Dashboard */}
            <Route
              path="/admin-dashboard"
              element={
                <PrivateRoute adminOnly={true}>
                  <AdminDashboard />
                </PrivateRoute>
              }
            />
          </Routes>
        </main>
        <Footer />
      </div>
    </Router>
  );
}

export default App;
