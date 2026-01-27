import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { RiMenu3Line, RiCloseLine } from "react-icons/ri";
import Cookies from "js-cookie";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../redux/actions/authaction"; 
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const Header = () => {
  const [toggle, setToggle] = useState(false);
  const user = useSelector((state) => state.auth?.user);
  const { accessToken } = useSelector((state) => state.auth);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Check token from cookies
  useEffect(() => {
    const token = Cookies.get("sign-language-ai-access-token");
    setIsLoggedIn(!!token);
  }, [accessToken]);

  // Welcome toast
  useEffect(() => {
    if (isLoggedIn && user) {
      toast.success(`Welcome ${user?.username}! You are logged in.`);
    }
  }, [isLoggedIn, user]);

  const handleLogout = () => {
    dispatch(logout());
    Cookies.remove("sign-language-ai-access-token");
    toast.success("Logged Out Successfully!");
    navigate("/login");
    setToggle(false);
  };

  const handleLoginRedirect = () => {
    navigate("/login");
  };

  // Determine dashboard link based on user role
  const dashboardLink = user?.isAdmin ? "/admin-dashboard" : "/dashboard";

  return (
    <>
      <header className="w-full border-b shadow-md text-white bg-gray-700">
        <div className="max-w-7xl mx-auto flex justify-between items-center px-6 py-3">
          {/* Logo */}
          <div className="flex items-center space-x-2">
            <img 
              src="/logo.png" 
              alt="ZSL Logo" 
              className="h-28 w-28 md:h-32 md:w-32" 
            />
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-6">
            <Link to="/" className="hover:text-primary transition">Home</Link>
            <Link to="/detect" className="hover:text-primary transition">Detect</Link>
            {accessToken && (
              <>
                <Link to={dashboardLink} className="hover:text-primary transition">Dashboard</Link>
                <Link to="/profile" className="hover:text-primary transition">Profile</Link>
                <button
                  onClick={handleLogout}
                  className="bg-red-600 hover:bg-red-500 px-3 py-1 rounded-md transition"
                >
                  Logout
                </button>
              </>
            )}
            {!accessToken && (
              <button
                onClick={handleLoginRedirect}
                className="text-black font-semibold bg-primary hover:bg-secondary px-4 py-2 rounded-md transition"
              >
                Login
              </button>
            )}
          </nav>

          {/* Mobile Menu Toggle */}
          <div className="md:hidden flex items-center">
            {toggle ? (
              <RiCloseLine size={27} onClick={() => setToggle(false)} />
            ) : (
              <RiMenu3Line size={27} onClick={() => setToggle(true)} />
            )}
          </div>
        </div>

        {/* Mobile Navigation */}
        {toggle && (
          <div className="md:hidden bg-gray-800 px-6 py-4 flex flex-col space-y-3">
            <Link to="/" className="hover:text-primary transition" onClick={() => setToggle(false)}>Home</Link>
            <Link to="/detect" className="hover:text-primary transition" onClick={() => setToggle(false)}>Detect</Link>
            {accessToken && (
              <>
                <Link to={dashboardLink} className="hover:text-primary transition" onClick={() => setToggle(false)}>Dashboard</Link>
                <Link to="/profile" className="hover:text-primary transition" onClick={() => setToggle(false)}>Profile</Link>
                <button
                  onClick={handleLogout}
                  className="bg-red-600 hover:bg-red-500 px-3 py-1 rounded-md transition"
                >
                  Logout
                </button>
              </>
            )}
            {!accessToken && (
              <button
                onClick={handleLoginRedirect}
                className="text-black bg-primary hover:bg-secondary text-white px-4 py-2 rounded-md transition"
              >
                Login
              </button>
            )}
          </div>
        )}
      </header>
      <ToastContainer position="top-right" autoClose={3000} />
    </>
  );
};

export default Header;
