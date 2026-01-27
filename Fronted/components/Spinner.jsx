import React from "react";
import Loader from "/src/assets/Spinner.svg"; // corrected path

const Spinner = () => {
  return (
    <div className="flex justify-center items-center h-full">
      <img src={Loader} alt="loader" className="w-16 h-16" />
    </div>
  );
};

export default Spinner;
