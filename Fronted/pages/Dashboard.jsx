import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getSignData } from "/redux/actions/signdataaction";
import ChartComp from "../components/ChartComp";
import NoData from "/src/assets/No-data.svg";
import Spinner from "../components/Spinner";
import { useNavigate } from "react-router-dom";
import FeedbackModal from "../components/FeedbackModal";

const Dashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);

  const { loading: authLoader, accessToken } = useSelector((state) => state.auth);
  const { signDataList = [], loading: signDataLoading = false } = useSelector(
    (state) => state.signData || {}
  );

  useEffect(() => {
    if (!authLoader && !accessToken) {
      navigate("/");
    } else {
      dispatch(getSignData());
    }
  }, [accessToken, authLoader, navigate, dispatch]);

  // Flatten all signs
  const allSigns =
    Array.isArray(signDataList) && signDataList.length > 0
      ? signDataList.flatMap((data) => data.signsPerformed || [data])
      : [];

  const hasSignData = allSigns.length > 0;

  // Unique gestures
  const uniqueGestures = new Set(allSigns.map((s) => s.gestureName || s.SignDetected));

  // Total gestures: sum of all counts
  const totalGestures = allSigns.reduce((sum, s) => sum + (s.count || 1), 0);

  return (
    <div className="px-4 md:px-12 lg:px-24 py-8 bg-gray-900 min-h-screen text-white w-full max-w-screen-xl mx-auto">
      {/* Sticky Feedback Button */}
      <button
        onClick={() => setIsFeedbackOpen(true)}
        className="fixed bottom-6 right-6 bg-primary-gradient text-black px-6 py-3 rounded-full shadow-xl hover:scale-110 transition-transform z-50"
      >
        Feedback
      </button>

      {/* Summary Cards */}
     {hasSignData && (
  <div className="flex flex-col md:flex-row gap-6 mb-10">
    <div className="flex-1 p-6 bg-gray-800/40 backdrop-blur-md rounded-2xl shadow-xl hover:shadow-2xl transition transform hover:scale-105">
      <h4 className="text-primary text-2xl font-semibold mb-2">Total Gestures</h4>
      <p className="text-3xl font-bold text-white">{totalGestures}</p>
    </div>

    <div className="flex-1 p-6 bg-gray-800/40 backdrop-blur-md rounded-2xl shadow-xl hover:shadow-2xl transition transform hover:scale-105">
      <h4 className="text-primary text-2xl font-semibold mb-2">Unique Gestures</h4>
      <p className="text-3xl font-bold text-white">{uniqueGestures.size}</p>
    </div>
  </div>
)}

      {/* Main Chart */}
      {signDataLoading || authLoader ? (
        <Spinner />
      ) : hasSignData ? (
        <div className="p-6 bg-gray-800/50 backdrop-blur-md rounded-2xl shadow-2xl hover:shadow-3xl transition mb-8">
          <ChartComp signDataList={allSigns} />
        </div>
      ) : (
        <div className="text-center py-20">
          <img src={NoData} alt="no-data" className="w-80 mx-auto mb-4" />
          <h3 className="gradient__text text-lg">
            No Data to Display. Please go back to Detect to mark your learning.
          </h3>
        </div>
      )}

      {/* Recent Gestures */}
      {hasSignData && (
        <div className="mb-10">
          <h3 className="text-2xl font-bold mb-5 text-primary">Recent Gestures</h3>
          <div className="grid md:grid-cols-4 gap-6">
            {allSigns.slice(-8).map((gesture, idx) => (
              <div
                key={idx}
                className="p-4 bg-gray-800/40 backdrop-blur-md rounded-2xl shadow-lg hover:shadow-2xl transition transform hover:scale-105"
              >
                <p className="font-semibold text-lg">{gesture.gestureName || gesture.SignDetected}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      <FeedbackModal isOpen={isFeedbackOpen} onClose={() => setIsFeedbackOpen(false)} />

      <style>
        {`
          .text-gradient {
            background: linear-gradient(90deg, #fa02b2, #66FF00);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
          }
        `}
      </style>
    </div>
  );
};

export default Dashboard;
