"use client";

import dynamic from "next/dynamic";

// Leaflet requires window/document — disable SSR
const MapView = dynamic(() => import("@/components/MapView"), { ssr: false });

export default function MapPage() {
  return (
    <div className="flex-1 flex flex-col">
      <div className="px-4 py-3 border-b border-neon-green/20">
        <h1 className="text-neon-green text-sm tracking-widest">
          {"// DROP-OFF LOCATIONS — SAN ANTONIO"}
        </h1>
      </div>
      <div className="flex-1 relative min-h-[400px]">
        <MapView />
      </div>
    </div>
  );
}
