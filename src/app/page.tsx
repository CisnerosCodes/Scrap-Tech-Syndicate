"use client";

import { useRef, useState, useCallback } from "react";
import GlitchText from "@/components/GlitchText";

interface ScanResult {
  deviceName: string;
  condition: string;
  verdict: "REVIVE" | "SALVAGE" | "RECYCLE";
  salvageableParts: string[];
  carbonSavedKg: number;
  actionPlan: string;
}

const LOADING_LINES = [
  "> INITIALIZING SCAN PROTOCOL...",
  "> ANALYZING SILICON TRACES...",
  "> CROSS-REFERENCING COMPONENT DATABASE...",
  "> CALCULATING CARBON OFFSET...",
  "> GENERATING VERDICT...",
];

const VERDICT_COLORS: Record<string, string> = {
  REVIVE: "text-neon-green neon-glow-green",
  SALVAGE: "text-terminal-amber",
  RECYCLE: "text-hot-pink neon-glow-pink",
};

export default function ScannerPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [streaming, setStreaming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setStreaming(true);
        setResult(null);
        setError(null);
      }
    } catch {
      setError("Camera access denied. Please allow camera permissions.");
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (videoRef.current?.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach((t) => t.stop());
      videoRef.current.srcObject = null;
      setStreaming(false);
    }
  }, []);

  const captureAndScan = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0);
    const imageData = canvas.toDataURL("image/jpeg", 0.8);

    stopCamera();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: imageData }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Scan failed");
      }

      const data: ScanResult = await res.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scan failed");
    } finally {
      setLoading(false);
    }
  }, [stopCamera]);

  return (
    <div className="flex-1 flex flex-col items-center px-4 py-6 gap-6 max-w-lg mx-auto w-full">
      <h1 className="text-neon-green text-xl tracking-widest neon-glow-green">
        {"// HARDWARE SCANNER"}
      </h1>

      {/* Camera viewport */}
      <div className="relative w-full aspect-[4/3] bg-charcoal rounded border border-neon-green/30 overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
        />
        {!streaming && !loading && !result && (
          <div className="absolute inset-0 flex items-center justify-center text-gray-600 text-sm">
            {"[ CAMERA OFFLINE ]"}
          </div>
        )}
        {/* Crosshair overlay */}
        {streaming && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-48 h-48 border border-neon-green/50 rounded-sm" />
            <div className="absolute w-0.5 h-12 bg-neon-green/30" />
            <div className="absolute w-12 h-0.5 bg-neon-green/30" />
          </div>
        )}
      </div>

      <canvas ref={canvasRef} className="hidden" />

      {/* Controls */}
      <div className="flex gap-3">
        {!streaming ? (
          <button
            onClick={startCamera}
            disabled={loading}
            className="px-6 py-2 bg-neon-green/10 border border-neon-green text-neon-green rounded hover:bg-neon-green/20 transition-colors disabled:opacity-50 text-sm tracking-wider"
          >
            {"[ ACTIVATE CAMERA ]"}
          </button>
        ) : (
          <>
            <button
              onClick={captureAndScan}
              className="px-6 py-2 bg-hot-pink/10 border border-hot-pink text-hot-pink rounded hover:bg-hot-pink/20 transition-colors text-sm tracking-wider"
            >
              {"[ SCAN ]"}
            </button>
            <button
              onClick={stopCamera}
              className="px-4 py-2 border border-gray-600 text-gray-400 rounded hover:border-gray-400 transition-colors text-sm"
            >
              {"[ CANCEL ]"}
            </button>
          </>
        )}
      </div>

      {/* Loading state */}
      {loading && (
        <div className="w-full p-4 bg-charcoal/50 border border-neon-green/20 rounded">
          <GlitchText lines={LOADING_LINES} interval={200} />
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="w-full p-4 bg-red-900/20 border border-red-500/50 rounded text-red-400 text-sm">
          {">"} ERROR: {error}
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="w-full p-4 bg-charcoal/50 border border-neon-green/20 rounded space-y-3 text-sm">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-gray-500 text-xs">DEVICE IDENTIFIED</div>
              <div className="text-neon-green text-lg">{result.deviceName}</div>
            </div>
            <span
              className={`text-lg font-bold tracking-wider ${VERDICT_COLORS[result.verdict] || "text-gray-400"}`}
            >
              [{result.verdict}]
            </span>
          </div>

          <div>
            <div className="text-gray-500 text-xs">CONDITION</div>
            <div>{result.condition}</div>
          </div>

          <div>
            <div className="text-gray-500 text-xs">SALVAGEABLE PARTS</div>
            <div className="flex flex-wrap gap-2 mt-1">
              {result.salvageableParts.map((part) => (
                <span
                  key={part}
                  className="px-2 py-0.5 bg-neon-green/10 border border-neon-green/30 text-neon-green rounded text-xs"
                >
                  {part}
                </span>
              ))}
            </div>
          </div>

          <div>
            <div className="text-gray-500 text-xs">CARBON OFFSET</div>
            <div className="text-neon-green">
              ~{result.carbonSavedKg} kg CO₂ saved
            </div>
          </div>

          <div>
            <div className="text-gray-500 text-xs">ACTION PLAN</div>
            <div className="text-terminal-amber">{"> "}{result.actionPlan}</div>
          </div>

          <button
            onClick={startCamera}
            className="w-full mt-2 px-4 py-2 bg-neon-green/10 border border-neon-green text-neon-green rounded hover:bg-neon-green/20 transition-colors text-sm tracking-wider"
          >
            {"[ SCAN ANOTHER ]"}
          </button>
        </div>
      )}
    </div>
  );
}
