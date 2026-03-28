"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

// Leaflet requires window/document — disable SSR
const MapView = dynamic(() => import("@/components/MapView"), { ssr: false });

const TITLES: Record<string, string> = {
  repair: "// NEARBY REPAIR SHOPS",
  recycling: "// E-WASTE DROP-OFF LOCATIONS",
};

function MapContent() {
  const searchParams = useSearchParams();
  const type = searchParams.get("type") || "recycling";
  const title = TITLES[type] || TITLES.recycling;

  return (
    <div className="flex-1 flex flex-col">
      <div className="px-4 py-3 border-b border-neon-green/20 flex items-center justify-between">
        <h1 className="text-neon-green text-sm tracking-widest">{title}</h1>
        <div className="flex gap-2">
          <a
            href="/map?type=recycling"
            className={`px-2 py-1 text-xs rounded border transition-colors ${
              type === "recycling"
                ? "border-neon-green text-neon-green bg-neon-green/10"
                : "border-gray-600 text-gray-500 hover:text-neon-green"
            }`}
          >
            RECYCLE
          </a>
          <a
            href="/map?type=repair"
            className={`px-2 py-1 text-xs rounded border transition-colors ${
              type === "repair"
                ? "border-neon-green text-neon-green bg-neon-green/10"
                : "border-gray-600 text-gray-500 hover:text-neon-green"
            }`}
          >
            REPAIR
          </a>
        </div>
      </div>
      <div className="relative" style={{ height: "calc(100vh - 100px)" }}>
        <MapView searchType={type} />
      </div>
    </div>
  );
}

export default function MapPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center text-neon-green font-mono text-sm animate-pulse">
          {"> LOADING MAP GRID..."}
        </div>
      }
    >
      <MapContent />
    </Suspense>
  );
}
