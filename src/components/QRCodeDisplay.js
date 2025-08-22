import React, { useRef, useEffect } from "react";
import QRious from "qrious";

const QRCodeDisplay = ({ value, size = 256, className = "" }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (value && canvasRef.current) {
      try {
        const qr = new QRious({
          element: canvasRef.current,
          value: value,
          size: size,
          background: "white",
          foreground: "black",
          level: "M",
        });
      } catch (error) {
        console.error("Error generating QR code:", error);
      }
    }
  }, [value, size]);

  if (!value) {
    return (
      <div
        className={`flex items-center justify-center bg-gray-100 rounded-lg ${className}`}
        style={{ width: size, height: size }}
      >
        <span className="text-gray-500">No QR Code</span>
      </div>
    );
  }

  return (
    <div className={`flex justify-center ${className}`}>
      <canvas
        ref={canvasRef}
        className="border border-gray-200 rounded-lg shadow-sm"
      />
    </div>
  );
};

export default QRCodeDisplay;
