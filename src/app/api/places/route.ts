import { NextRequest, NextResponse } from "next/server";

// Search queries tailored to find e-waste relevant locations
const SEARCH_QUERIES: Record<string, string[]> = {
  repair: [
    "computer repair shop",
    "electronics repair service",
  ],
  recycling: [
    "e-waste recycling center",
    "electronics recycling drop off",
    "university IEEE computer club",
    "electronics donation center",
  ],
};

interface PlaceResult {
  name: string;
  address: string;
  lat: number;
  lng: number;
  rating: number | null;
  type: string;
}

export async function GET(request: NextRequest) {
  try {
    const apiKey = process.env.MAPS_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "MAPS_API_KEY not configured" },
        { status: 500 }
      );
    }

    const { searchParams } = new URL(request.url);
    const lat = searchParams.get("lat");
    const lng = searchParams.get("lng");
    const type = searchParams.get("type") || "recycling";

    if (!lat || !lng) {
      return NextResponse.json(
        { error: "lat and lng are required" },
        { status: 400 }
      );
    }

    const queries = SEARCH_QUERIES[type] || SEARCH_QUERIES.recycling;

    // Run all search queries in parallel
    const allResults = await Promise.all(
      queries.map((query) => searchPlaces(apiKey, query, parseFloat(lat), parseFloat(lng)))
    );

    // Flatten, deduplicate by name+address, and sort by rating
    const seen = new Set<string>();
    const places: PlaceResult[] = [];

    for (const results of allResults) {
      for (const place of results) {
        const key = `${place.name}|${place.address}`;
        if (!seen.has(key)) {
          seen.add(key);
          places.push(place);
        }
      }
    }

    places.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));

    return NextResponse.json({ places });
  } catch (error) {
    console.error("Places API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch places" },
      { status: 500 }
    );
  }
}

async function searchPlaces(
  apiKey: string,
  query: string,
  lat: number,
  lng: number
): Promise<PlaceResult[]> {
  const res = await fetch(
    "https://places.googleapis.com/v1/places:searchText",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask":
          "places.displayName,places.location,places.formattedAddress,places.rating",
      },
      body: JSON.stringify({
        textQuery: query,
        locationBias: {
          circle: {
            center: { latitude: lat, longitude: lng },
            radius: 10000, // 10km radius
          },
        },
        maxResultCount: 10,
      }),
    }
  );

  if (!res.ok) {
    console.error(`Places search failed for "${query}":`, res.status, await res.text());
    return [];
  }

  const data = await res.json();
  if (!data.places) return [];

  return data.places.map(
    (p: {
      displayName?: { text?: string };
      formattedAddress?: string;
      location?: { latitude?: number; longitude?: number };
      rating?: number;
    }) => ({
      name: p.displayName?.text || "Unknown",
      address: p.formattedAddress || "",
      lat: p.location?.latitude || 0,
      lng: p.location?.longitude || 0,
      rating: p.rating ?? null,
      type: query,
    })
  );
}
