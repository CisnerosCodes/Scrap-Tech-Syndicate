"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import Link from "next/link";
import GlitchText from "@/components/GlitchText";

interface ScanResult {
  deviceName: string;
  condition: string;
  verdict: "REVIVE" | "SALVAGE" | "RECYCLE";
  salvageableParts: string[];
  carbonSavedKg: number;
  actionPlan: string;
  confidencePercent?: number;
}

const LOADING_LINES = [
  "> INITIALIZING SCAN PROTOCOL...",
  "> ANALYZING SILICON TRACES...",
  "> CROSS-REFERENCING COMPONENT DATABASE...",
  "> CALCULATING CARBON OFFSET...",
  "> GENERATING VERDICT...",
];

const DEVICE_LOADING_LINES = [
  "> JACKING INTO LOCAL HARDWARE...",
  "> READING CPU REGISTERS...",
  "> PROBING GPU SILICON...",
  "> ESTIMATING STORAGE BANKS...",
  "> COMPILING DEVICE PROFILE...",
];

interface DeviceSpecs {
  userAgent: string;
  hardwareConcurrency: number | null;
  deviceMemory: number | null;
  gpu: string | null;
  screenWidth: number;
  screenHeight: number;
  devicePixelRatio: number;
  storageQuotaGB: number | null;
  platform: string;
  connectionType: string | null;
  selectedDevice: string | null;
}

const DEVICE_DATABASE: Record<string, string[]> = {
  Lenovo: [
    "ThinkPad X1 Carbon (Gen 11)",
    "ThinkPad X1 Carbon (Gen 10)",
    "ThinkPad X1 Carbon (Gen 9)",
    "ThinkPad T14s (Gen 4)",
    "ThinkPad T14 (Gen 3)",
    "ThinkPad T480",
    "ThinkPad E14",
    "ThinkPad L14",
    "IdeaPad 5 15",
    "IdeaPad 3 15",
    "IdeaPad Flex 5",
    "IdeaPad Slim 7",
    "Legion 5 Pro",
    "Legion 5i",
    "Legion 7",
    "Yoga 9i",
    "Yoga 7i",
    "Yoga Slim 7",
    "ThinkCentre M720",
    "ThinkCentre M920",
    "IdeaCentre 5i",
  ],
  Dell: [
    "XPS 13 (9315)",
    "XPS 13 (9310)",
    "XPS 15 (9530)",
    "XPS 15 (9520)",
    "XPS 17 (9730)",
    "Latitude 5540",
    "Latitude 5530",
    "Latitude 5520",
    "Latitude 7440",
    "Latitude 3420",
    "Inspiron 15 3520",
    "Inspiron 15 5510",
    "Inspiron 14 5420",
    "Inspiron 16 7610",
    "Vostro 3520",
    "Precision 5570",
    "OptiPlex 7090",
    "OptiPlex 5090",
    "G15 Gaming",
    "Alienware m15 R7",
  ],
  HP: [
    "EliteBook 840 G9",
    "EliteBook 840 G8",
    "EliteBook 850 G8",
    "EliteBook x360 1040 G9",
    "ProBook 450 G9",
    "ProBook 440 G9",
    "Pavilion 15",
    "Pavilion x360 14",
    "Envy x360 15",
    "Envy 17",
    "Spectre x360 14",
    "Spectre x360 16",
    "OMEN 16",
    "OMEN 17",
    "Victus 15",
    "ZBook Firefly 14 G9",
    "ProDesk 400 G7",
    "EliteDesk 800 G9",
  ],
  Apple: [
    "MacBook Air M1 (2020)",
    "MacBook Air M2 (2022)",
    "MacBook Air M3 (2024)",
    "MacBook Pro 14\" M3 (2023)",
    "MacBook Pro 14\" M2 Pro (2023)",
    "MacBook Pro 16\" M3 Pro (2023)",
    "MacBook Pro 13\" M2 (2022)",
    "MacBook Pro 16\" M1 Pro (2021)",
    "iMac 24\" M3 (2023)",
    "iMac 24\" M1 (2021)",
    "Mac Mini M2 (2023)",
    "Mac Mini M2 Pro (2023)",
    "Mac Studio M2 Max (2023)",
    "Mac Pro M2 Ultra (2023)",
    "iPhone 15",
    "iPhone 14",
    "iPhone 13",
    "iPad Air M2 (2024)",
    "iPad Pro M4 (2024)",
    "iPad 10th Gen (2022)",
  ],
  ASUS: [
    "ZenBook 14 UX3402",
    "ZenBook 14 OLED",
    "ZenBook Pro 16X",
    "VivoBook 15 X1502",
    "VivoBook S 14",
    "ROG Zephyrus G14",
    "ROG Zephyrus G16",
    "ROG Strix G15",
    "ROG Flow X13",
    "TUF Gaming F15",
    "TUF Gaming A15",
    "ProArt StudioBook 16",
    "Chromebook CX1",
    "ExpertBook B5",
  ],
  Acer: [
    "Aspire 5 A515",
    "Aspire 3 A315",
    "Aspire Vero",
    "Swift 3 SF314",
    "Swift 5 SF514",
    "Swift Go 14",
    "Nitro 5 AN515",
    "Nitro 5 AN517",
    "Predator Helios 300",
    "Predator Triton 500",
    "Spin 5 SP514",
    "Chromebook 314",
    "TravelMate P2",
  ],
  Samsung: [
    "Galaxy Book3 Pro 360",
    "Galaxy Book3 Pro",
    "Galaxy Book3 Ultra",
    "Galaxy Book2 Pro",
    "Galaxy Book Go",
    "Galaxy S24 Ultra",
    "Galaxy S24+",
    "Galaxy S24",
    "Galaxy S23 Ultra",
    "Galaxy S23",
    "Galaxy A54",
    "Galaxy A34",
    "Galaxy Z Fold 5",
    "Galaxy Z Flip 5",
    "Galaxy Tab S9",
    "Galaxy Tab A9",
  ],
  Microsoft: [
    "Surface Pro 9",
    "Surface Pro 8",
    "Surface Pro 7",
    "Surface Laptop 5",
    "Surface Laptop 4",
    "Surface Laptop Go 3",
    "Surface Laptop Studio 2",
    "Surface Go 3",
    "Surface Book 3",
  ],
  Google: [
    "Pixel 8 Pro",
    "Pixel 8",
    "Pixel 7a",
    "Pixel 7 Pro",
    "Pixel 7",
    "Pixel 6a",
    "Pixelbook Go",
    "Pixel Tablet",
  ],
};

async function detectDeviceSpecs(): Promise<DeviceSpecs> {
  let gpu: string | null = null;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    if (gl && gl instanceof WebGLRenderingContext) {
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      if (ext) {
        gpu = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
      }
    }
  } catch { /* unsupported */ }

  let storageQuotaGB: number | null = null;
  try {
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      if (est.quota) {
        storageQuotaGB = Math.round(est.quota / (1024 ** 3));
      }
    }
  } catch { /* unsupported */ }

  return {
    userAgent: navigator.userAgent,
    hardwareConcurrency: navigator.hardwareConcurrency ?? null,
    deviceMemory: (navigator as any).deviceMemory ?? null,
    gpu,
    screenWidth: screen.width,
    screenHeight: screen.height,
    devicePixelRatio: window.devicePixelRatio,
    storageQuotaGB,
    platform: navigator.platform,
    connectionType: (navigator as any).connection?.effectiveType ?? null,
    selectedDevice: null,
  };
}

// Map device name keywords to guide sections
function getGuideSection(deviceName: string): string {
  const name = deviceName.toLowerCase();
  if (name.includes("phone") || name.includes("android") || name.includes("pixel") || name.includes("galaxy") || name.includes("tablet") || name.includes("ipad")) {
    return "android";
  }
  if (name.includes("cisco") && (name.includes("switch") || name.includes("router") || name.includes("catalyst"))) {
    return "network";
  }
  if (name.includes("voip") || name.includes("ip phone") || name.includes("cisco") || name.includes("polycom")) {
    return "voip";
  }
  return "pc"; // default for laptops, desktops, GPUs, motherboards, etc.
}

const VERDICT_COLORS: Record<string, string> = {
  REVIVE: "text-neon-green neon-glow-green",
  SALVAGE: "text-terminal-amber",
  RECYCLE: "text-hot-pink neon-glow-pink",
};

interface HistoryEntry {
  id: string;
  result: ScanResult;
  timestamp: number;
  mode: "camera" | "device";
}

const HISTORY_KEY = "sts_scan_history";

function loadHistory(): HistoryEntry[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveToHistory(entry: HistoryEntry) {
  const history = loadHistory();
  history.unshift(entry);
  // Keep last 20
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 20)));
}

function exportResultToClipboard(result: ScanResult) {
  const text = [
    `SCRAPTECH SYNDICATE — SCAN REPORT`,
    `${"=".repeat(40)}`,
    `Device: ${result.deviceName}`,
    `Verdict: ${result.verdict}`,
    `Confidence: ${result.confidencePercent ?? "N/A"}%`,
    `Condition: ${result.condition}`,
    `Salvageable: ${result.salvageableParts.join(", ")}`,
    `Carbon Saved: ~${result.carbonSavedKg} kg CO₂`,
    `Action: ${result.actionPlan}`,
    `${"=".repeat(40)}`,
    `Scanned: ${new Date().toLocaleString()}`,
  ].join("\n");
  navigator.clipboard.writeText(text);
}

function exportHistoryToCSV(history: HistoryEntry[]) {
  const header = "Date,Device,Verdict,Confidence %,Condition,Parts,Carbon (kg),Action Plan";
  const rows = history.map((h) => {
    const d = new Date(h.timestamp).toLocaleString();
    const r = h.result;
    return [d, r.deviceName, r.verdict, r.confidencePercent ?? "N/A", r.condition, r.salvageableParts.join("; "), r.carbonSavedKg, r.actionPlan]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(",");
  });
  const csv = [header, ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `scraptech-scans-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// Browser limitation labels for detected specs
const SPEC_LABELS: { key: keyof DeviceSpecs; label: string; limitation: string | null; format: (v: unknown) => string }[] = [
  { key: "hardwareConcurrency", label: "CPU Cores", limitation: "Browser may cap this value", format: (v) => v ? `${v} threads` : "Hidden" },
  { key: "deviceMemory", label: "RAM", limitation: "Bucketed by browser (0.25-8 GB range)", format: (v) => v ? `~${v} GB (estimated)` : "Hidden by browser" },
  { key: "gpu", label: "GPU", limitation: "Often masked by fingerprint protection", format: (v) => v ? String(v) : "Blocked" },
  { key: "storageQuotaGB", label: "Storage", limitation: "~60% of actual disk (browser quota)", format: (v) => v ? `~${v} GB (quota)` : "Unavailable" },
  { key: "platform", label: "Platform", limitation: null, format: (v) => String(v || "Unknown") },
  { key: "connectionType", label: "Connection", limitation: null, format: (v) => v ? String(v) : "Unknown" },
];

export default function ScannerPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [streaming, setStreaming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scanMode, setScanMode] = useState<"camera" | "device" | null>(null);
  const [selectedBrand, setSelectedBrand] = useState("");
  const [selectedModel, setSelectedModel] = useState("");
  const [customModel, setCustomModel] = useState("");
  const [detectedSpecs, setDetectedSpecs] = useState<DeviceSpecs | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setHistory(loadHistory());
  }, []);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setStreaming(true);
        setResult(null);
        setError(null);
      }
    } catch (err) {
      console.error("Camera error:", err);
      setError(
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Camera access denied. Please allow camera permissions in your browser settings."
          : `Camera failed: ${err instanceof Error ? err.message : "Unknown error"}`
      );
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

  const scanThisDevice = useCallback(async () => {
    setScanMode("device");
    setLoading(true);
    setError(null);
    setResult(null);
    setStreaming(false);

    try {
      const specs = await detectDeviceSpecs();
      // Build the device name from dropdowns
      let deviceLabel: string | null = null;
      if (selectedBrand && selectedModel && selectedModel !== "Other") {
        deviceLabel = `${selectedBrand} ${selectedModel}`;
      } else if (selectedBrand && selectedModel === "Other" && customModel.trim()) {
        deviceLabel = `${selectedBrand} ${customModel.trim()}`;
      } else if (selectedBrand) {
        deviceLabel = selectedBrand;
      }
      specs.selectedDevice = deviceLabel;

      const res = await fetch("/api/scan-device", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(specs),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Device scan failed");
      }

      const data: ScanResult = await res.json();
      setResult(data);
      setDetectedSpecs(specs);
      const entry: HistoryEntry = { id: crypto.randomUUID(), result: data, timestamp: Date.now(), mode: "device" };
      saveToHistory(entry);
      setHistory(loadHistory());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Device scan failed");
    } finally {
      setLoading(false);
    }
  }, [selectedBrand, selectedModel, customModel]);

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
    setScanMode("camera");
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
      setDetectedSpecs(null);
      const entry: HistoryEntry = { id: crypto.randomUUID(), result: data, timestamp: Date.now(), mode: "camera" };
      saveToHistory(entry);
      setHistory(loadHistory());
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

      {/* Device ID dropdowns */}
      {!streaming && !result && (
        <div className="w-full space-y-2">
          <div className="text-gray-500 text-xs tracking-wider">{"> DEVICE ID (optional)"}</div>
          <div className="flex gap-2">
            <select
              value={selectedBrand}
              onChange={(e) => {
                setSelectedBrand(e.target.value);
                setSelectedModel("");
                setCustomModel("");
              }}
              disabled={loading}
              className="flex-1 px-3 py-2 bg-charcoal border border-neon-green/30 text-neon-green rounded text-sm appearance-none cursor-pointer disabled:opacity-50 focus:border-neon-green focus:outline-none"
            >
              <option value="">-- BRAND --</option>
              {Object.keys(DEVICE_DATABASE).map((brand) => (
                <option key={brand} value={brand}>{brand}</option>
              ))}
              <option value="Other">Other</option>
            </select>

            {selectedBrand && selectedBrand !== "Other" && (
              <select
                value={selectedModel}
                onChange={(e) => {
                  setSelectedModel(e.target.value);
                  setCustomModel("");
                }}
                disabled={loading}
                className="flex-1 px-3 py-2 bg-charcoal border border-neon-green/30 text-neon-green rounded text-sm appearance-none cursor-pointer disabled:opacity-50 focus:border-neon-green focus:outline-none"
              >
                <option value="">-- MODEL --</option>
                {(DEVICE_DATABASE[selectedBrand] || []).map((model) => (
                  <option key={model} value={model}>{model}</option>
                ))}
                <option value="Other">Other</option>
              </select>
            )}
          </div>

          {/* Custom model input for "Other" */}
          {((selectedBrand === "Other") || (selectedBrand && selectedModel === "Other")) && (
            <input
              type="text"
              value={customModel}
              onChange={(e) => setCustomModel(e.target.value)}
              disabled={loading}
              placeholder={selectedBrand === "Other" ? "e.g. Razer Blade 15" : `e.g. ${selectedBrand} model name`}
              className="w-full px-3 py-2 bg-charcoal border border-terminal-amber/30 text-terminal-amber rounded text-sm placeholder:text-terminal-amber/40 disabled:opacity-50 focus:border-terminal-amber focus:outline-none"
            />
          )}
        </div>
      )}

      {/* Controls */}
      <div className="flex gap-3">
        {!streaming ? (
          <>
            <button
              onClick={startCamera}
              disabled={loading}
              className="px-6 py-2 bg-neon-green/10 border border-neon-green text-neon-green rounded hover:bg-neon-green/20 transition-colors disabled:opacity-50 text-sm tracking-wider"
            >
              {"[ ACTIVATE CAMERA ]"}
            </button>
            <button
              onClick={scanThisDevice}
              disabled={loading}
              className="px-6 py-2 bg-terminal-amber/10 border border-terminal-amber text-terminal-amber rounded hover:bg-terminal-amber/20 transition-colors disabled:opacity-50 text-sm tracking-wider"
            >
              {"[ SCAN THIS DEVICE ]"}
            </button>
          </>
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
          <GlitchText lines={scanMode === "device" ? DEVICE_LOADING_LINES : LOADING_LINES} interval={200} />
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

          {/* Confidence Meter */}
          {result.confidencePercent != null && (
            <div>
              <div className="text-gray-500 text-xs mb-1">AI CONFIDENCE</div>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-2 bg-charcoal rounded-full overflow-hidden border border-neon-green/10">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      result.confidencePercent >= 75
                        ? "bg-neon-green"
                        : result.confidencePercent >= 50
                          ? "bg-terminal-amber"
                          : "bg-hot-pink"
                    }`}
                    style={{ width: `${result.confidencePercent}%` }}
                  />
                </div>
                <span className={`text-sm font-bold tracking-wider ${
                  result.confidencePercent >= 75
                    ? "text-neon-green"
                    : result.confidencePercent >= 50
                      ? "text-terminal-amber"
                      : "text-hot-pink"
                }`}>
                  {result.confidencePercent}%
                </span>
              </div>
              <div className="text-[10px] text-gray-600 mt-1">
                {result.confidencePercent >= 75
                  ? "> High confidence — device clearly identified"
                  : result.confidencePercent >= 50
                    ? "> Moderate confidence — some specs inferred from limited data"
                    : "> Low confidence — heavy guesswork from masked browser data"}
              </div>
            </div>
          )}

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

          {/* Browser-detected specs panel (device scan only) */}
          {detectedSpecs && (
            <div className="mt-3 pt-3 border-t border-neon-green/10">
              <div className="flex items-center gap-2 mb-2">
                <div className="text-gray-500 text-xs tracking-wider">DETECTED HARDWARE</div>
                <span className="px-1.5 py-0.5 bg-terminal-amber/10 border border-terminal-amber/30 text-terminal-amber rounded text-[10px] tracking-wider">
                  BROWSER-LIMITED
                </span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                {SPEC_LABELS.map(({ key, label, limitation, format }) => {
                  const val = detectedSpecs[key];
                  return (
                    <div key={key} className="flex flex-col">
                      <div className="text-gray-600 text-[10px] flex items-center gap-1">
                        {label}
                        {limitation && (
                          <span className="text-terminal-amber/60" title={limitation}>~</span>
                        )}
                      </div>
                      <div className={`text-xs ${limitation && val ? "text-terminal-amber/80" : val ? "text-gray-300" : "text-gray-600"}`}>
                        {format(val)}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 text-[10px] text-gray-600 leading-relaxed">
                {">"} Values marked with ~ are estimated by the browser.
                Fingerprinting protections may bucket or mask real specs.
                For exact hardware data, a native app is required.
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-col gap-2 mt-2">
            <div className="flex gap-2">
              <Link
                href={`/map?type=${result.verdict === "REVIVE" ? "repair" : "recycling"}`}
                className="flex-1 px-4 py-2 bg-hot-pink/10 border border-hot-pink text-hot-pink rounded hover:bg-hot-pink/20 transition-colors text-sm tracking-wider text-center"
              >
                {result.verdict === "REVIVE"
                  ? "[ FIND REPAIR ]"
                  : "[ FIND DROP-OFF ]"}
              </Link>
              <Link
                href={`/guide?section=${getGuideSection(result.deviceName)}`}
                className="flex-1 px-4 py-2 bg-terminal-amber/10 border border-terminal-amber text-terminal-amber rounded hover:bg-terminal-amber/20 transition-colors text-sm tracking-wider text-center"
              >
                {"[ WIPE DATA ]"}
              </Link>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  exportResultToClipboard(result);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="flex-1 px-4 py-2 bg-charcoal border border-gray-600 text-gray-300 rounded hover:border-neon-green/50 hover:text-neon-green transition-colors text-sm tracking-wider"
              >
                {copied ? "[ COPIED! ]" : "[ EXPORT REPORT ]"}
              </button>
              <button
                onClick={() => {
                  setResult(null);
                  setDetectedSpecs(null);
                }}
                className="flex-1 px-4 py-2 bg-neon-green/10 border border-neon-green text-neon-green rounded hover:bg-neon-green/20 transition-colors text-sm tracking-wider"
              >
                {"[ SCAN ANOTHER ]"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Scan History */}
      {history.length > 0 && !loading && (
        <div className="w-full">
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="w-full flex items-center justify-between px-4 py-2 bg-charcoal/30 border border-neon-green/10 rounded text-xs text-gray-500 hover:text-neon-green/70 hover:border-neon-green/20 transition-colors"
          >
            <span className="tracking-wider">{"// SCAN HISTORY"} ({history.length})</span>
            <span>{showHistory ? "[ HIDE ]" : "[ SHOW ]"}</span>
          </button>

          {showHistory && (
            <div className="mt-2 space-y-2">
              {history.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between px-3 py-2 bg-charcoal/30 border border-neon-green/10 rounded text-xs cursor-pointer hover:border-neon-green/30 transition-colors"
                  onClick={() => {
                    setResult(entry.result);
                    setDetectedSpecs(null);
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`font-bold tracking-wider shrink-0 ${VERDICT_COLORS[entry.result.verdict] || "text-gray-400"}`}>
                      {entry.result.verdict}
                    </span>
                    <span className="text-gray-300 truncate">{entry.result.deviceName}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    <span className="text-gray-600 text-[10px]">
                      {entry.mode === "camera" ? "CAM" : "DEV"}
                    </span>
                    <span className="text-gray-600 text-[10px]">
                      {new Date(entry.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                </div>
              ))}
              <div className="flex gap-2">
                <button
                  onClick={() => exportHistoryToCSV(history)}
                  className="flex-1 px-3 py-1.5 bg-charcoal border border-gray-600 text-gray-400 rounded hover:border-neon-green/50 hover:text-neon-green transition-colors text-[11px] tracking-wider"
                >
                  {"[ EXPORT CSV ]"}
                </button>
                <button
                  onClick={() => {
                    localStorage.removeItem(HISTORY_KEY);
                    setHistory([]);
                    setShowHistory(false);
                  }}
                  className="px-3 py-1.5 bg-charcoal border border-gray-600 text-gray-500 rounded hover:border-hot-pink/50 hover:text-hot-pink transition-colors text-[11px] tracking-wider"
                >
                  {"[ CLEAR ]"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
