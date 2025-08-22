import React from "react";

const LoadingSpinner = ({
  size = "medium",
  color = "blue",
  className = "",
}) => {
  const getSizeClasses = () => {
    switch (size) {
      case "small":
        return "w-4 h-4 border-2";
      case "large":
        return "w-12 h-12 border-4";
      case "medium":
      default:
        return "w-8 h-8 border-3";
    }
  };

  const getColorClasses = () => {
    switch (color) {
      case "white":
        return "border-white border-t-transparent";
      case "green":
        return "border-green-200 border-t-green-600";
      case "red":
        return "border-red-200 border-t-red-600";
      case "blue":
      default:
        return "border-blue-200 border-t-blue-600";
    }
  };

  return (
    <div
      className={`${getSizeClasses()} ${getColorClasses()} rounded-full animate-spin ${className}`}
    ></div>
  );
};

export default LoadingSpinner;
