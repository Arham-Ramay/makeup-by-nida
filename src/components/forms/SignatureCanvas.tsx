"use client";

import React, { useRef, useEffect, useState } from "react";

interface SignatureCanvasProps {
  onSignatureChange: (signature: string) => void;
  initialSignature?: string;
}

const SignatureCanvas: React.FC<SignatureCanvasProps> = ({
  onSignatureChange,
  initialSignature,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);

  useEffect(() => {
    const initCanvas = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Get container width for responsive sizing
      const container = canvas.parentElement;
      const width = container ? container.clientWidth - 32 : 600; // Account for padding

      // Set canvas size - use device pixel ratio for crisp lines
      const dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr;
      canvas.height = 200 * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = "200px";

      // Scale context for high DPI displays
      ctx.scale(dpr, dpr);

      // Set drawing style
      ctx.strokeStyle = "#000000";
      ctx.fillStyle = "#ffffff";
      ctx.lineWidth = 2; // Line width in scaled coordinates
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Fill white background
      ctx.fillRect(0, 0, width, 200);

      // Load initial signature if provided
      if (initialSignature) {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, width, 200);
          setHasSignature(true);
        };
        img.src = initialSignature;
      }
    };

    // Initialize immediately
    initCanvas();

    // Also re-initialize on window resize
    window.addEventListener('resize', initCanvas);
    return () => window.removeEventListener('resize', initCanvas);
  }, [initialSignature]);

  const startDrawing = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    e.preventDefault();
    setIsDrawing(true);
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();

    // Get coordinates relative to canvas (already scaled by dpr in useEffect)
    const x =
      "touches" in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y =
      "touches" in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawing) return;
    e.preventDefault();
    e.stopPropagation();

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();

    // Get coordinates relative to canvas (context is already scaled, so use unscaled coordinates)
    const x =
      "touches" in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y =
      "touches" in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    ctx.lineTo(x, y);
    ctx.stroke();
    setHasSignature(true);

    // Convert to data URL and notify parent
    const dataURL = canvas.toDataURL();
    onSignatureChange(dataURL);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const container = canvas.parentElement;
    const width = container ? container.clientWidth - 32 : 600;

    // Clear and redraw white background
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, 200);

    setHasSignature(false);
    onSignatureChange("");

    // Reset drawing style after clear
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  };

  return (
    <div className="space-y-4">
      <div className="border-2 border-gray-700 rounded-lg bg-gray-900 p-4">
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="w-full cursor-crosshair bg-white rounded"
          style={{
            touchAction: "none",
            display: "block",
            width: "100%",
            height: "200px",
          }}
        />
      </div>
      <div className="flex justify-between items-center">
        <button
          type="button"
          onClick={clearSignature}
          className="text-gray-400 hover:text-white text-sm"
        >
          Clear Signature
        </button>
        {hasSignature && (
          <span className="text-green-400 text-sm">✓ Signature added</span>
        )}
      </div>
    </div>
  );
};

export default SignatureCanvas;
