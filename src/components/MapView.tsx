"use client";

import { useEffect, useState, useCallback } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

interface Place {
  name: string;
  address: string;
  lat: number;
  lng: number;
  rating: number | null;
  type: string;
}

interface MapViewProps {
  searchType?: string;
}

const SA_CENTER: [number, number] = [29.4241, -98.4936];

// Recenter map + invalidate size (fixes rendering in flex containers)
function RecenterMap({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.invalidateSize();
    map.setView(center, 13);
  }, [map, center]);
  return null;
}

export default function MapView({ searchType = "recycling" }: MapViewProps) {
  const [userPos, setUserPos] = useState<[number, number] | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const center = userPos || SA_CENTER;

  const fetchPlaces = useCallback(
    async (lat: number, lng: number) => {
      try {
        const res = await fetch(
          `/api/places?lat=${lat}&lng=${lng}&type=${searchType}`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        setPlaces(data.places || []);
      } catch (err) {
        console.error("Places fetch error:", err);
        setError("Could not load nearby locations.");
      } finally {
        setLoading(false);
      }
    },
    [searchType]
  );

  useEffect(() => {
    if (!navigator.geolocation) {
      fetchPlaces(SA_CENTER[0], SA_CENTER[1]);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserPos(coords);
        fetchPlaces(coords[0], coords[1]);
      },
      () => {
        setError("Location access denied. Showing San Antonio.");
        fetchPlaces(SA_CENTER[0], SA_CENTER[1]);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [fetchPlaces]);

  return (
    <div className="relative w-full" style={{ height: "100%" }}>
      {/* Loading overlay */}
      {loading && (
        <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-deep-black/80">
          <div className="text-neon-green text-sm font-mono animate-pulse">
            {"> SCANNING LOCAL GRID..."}
          </div>
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="absolute top-2 left-2 right-2 z-[1000] p-2 bg-charcoal/90 border border-yellow-500/30 rounded text-yellow-400 text-xs font-mono">
          {"> "}{error}
        </div>
      )}

      {/* Result count */}
      {!loading && places.length > 0 && (
        <div className="absolute bottom-2 left-2 z-[1000] px-2 py-1 bg-charcoal/90 border border-neon-green/30 rounded text-neon-green text-xs font-mono">
          {places.length} locations found
        </div>
      )}

      <MapContainer
        center={center}
        zoom={13}
        style={{ height: "100%", width: "100%", background: "#0a0a0f" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://carto.com/">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        <RecenterMap center={center} />

        {userPos && (
          <CircleMarker
            center={userPos}
            radius={10}
            pathOptions={{ fillColor: "#FF69B4", fillOpacity: 1, color: "#ffffff", weight: 3 }}
          >
            <Popup>
              <div className="font-mono text-xs text-hot-pink font-bold">Your Location</div>
            </Popup>
          </CircleMarker>
        )}

        {places.map((place, i) => (
          <CircleMarker
            key={`${place.name}-${i}`}
            center={[place.lat, place.lng]}
            radius={8}
            pathOptions={{ fillColor: "#39FF14", fillOpacity: 0.9, color: "#ffffff", weight: 2 }}
          >
            <Popup>
              <div className="font-mono text-xs space-y-1">
                <div className="font-bold text-neon-green">{place.name}</div>
                <div className="text-gray-200">{place.address}</div>
                {place.rating && (
                  <div className="text-terminal-amber">{"★"} {place.rating}/5</div>
                )}
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
