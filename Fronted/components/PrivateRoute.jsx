// src/components/PrivateRoute.jsx
import React from "react";
import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";

const PrivateRoute = ({ children, adminOnly = false }) => {
  const user = useSelector((state) => state.auth?.user);

  if (!user) {
    // Not logged in
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && !user.isAdmin) {
    // Logged-in non-admin trying to access admin-only page
    return <Navigate to="/dashboard" replace />;
  }

  // Logged-in admin or regular user accessing allowed page
  return children;
};

export default PrivateRoute;
