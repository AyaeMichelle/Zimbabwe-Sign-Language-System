import React from "react";

const ProgressBar = ({ progress }) => {
  return (
    <div className="w-full bg-gray-700 rounded-full h-6 overflow-hidden mt-2">
      <div
        className={`h-6 rounded-full transition-all duration-300 ${
          progress > 70 ? "bg-green-500 animate-pulse" : "bg-yellow-800"
        }`}
        style={{ width: `${progress}%` }}
      ></div>
    </div>
  );
};

export default ProgressBar;
