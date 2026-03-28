"use client";

import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix Leaflet default marker icons broken by Next.js bundling
const markerIcon = new L.DivIcon({
  className: "",
  html: `<div style="width:12px;height:12px;background:#39FF14;border:2px solid #0a0a0f;border-radius:50%;box-shadow:0 0 6px #39FF14;"></div>`,
  iconSize: [12, 12],
  iconAnchor: [6, 6],
});

// Placeholder e-waste drop-off locations in San Antonio
const DROP_OFF_LOCATIONS = [
  { name: "SA E-Waste Recycling Center", lat: 29.4441, lng: -98.4736 },
  { name: "TechCycle Drop-Off", lat: 29.4041, lng: -98.5136 },
  { name: "Green Circuit Hub", lat: 29.4541, lng: -98.5236 },
  { name: "Alamo Reclaim Station", lat: 29.3941, lng: -98.4636 },
];

// San Antonio center coordinates
const SA_CENTER: [number, number] = [29.4241, -98.4936];

export default function MapView() {
  return (
    <MapContainer
      center={SA_CENTER}
      zoom={12}
      className="w-full h-full"
      style={{ background: "#0a0a0f" }}
    >
      <TileLayer
        attribution='&copy; <a href="https://carto.com/">CARTO</a>'
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      />
      {DROP_OFF_LOCATIONS.map((loc) => (
        <Marker key={loc.name} position={[loc.lat, loc.lng]} icon={markerIcon}>
          <Popup>
            <div className="font-mono text-xs">
              <strong className="text-green-400">{loc.name}</strong>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
