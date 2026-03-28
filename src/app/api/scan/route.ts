import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const SCAN_PROMPT = `You are an e-waste assessment AI. Analyze this image of electronic hardware and return ONLY a JSON object with this exact structure:
{
  "deviceName": "String (e.g., 'NVIDIA RTX 3070', 'Dell Optiplex Motherboard')",
  "condition": "String (Brief visual assessment)",
  "verdict": "String (Must be exactly 'REVIVE', 'SALVAGE', or 'RECYCLE')",
  "salvageableParts": ["Array of Strings (e.g., ['RAM', 'Fans', 'Heatsink'])"],
  "carbonSavedKg": "Number (Estimated CO2 offset if repurposed instead of trashed)",
  "actionPlan": "String (1-2 sentences on what to do, e.g., 'Install Ubuntu Server for a homelab node.')"
}

Rules:
- verdict MUST be exactly one of: REVIVE, SALVAGE, or RECYCLE
- carbonSavedKg must be a number, not a string
- salvageableParts must be an array of strings
- Return ONLY valid JSON, no markdown, no explanation`;

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY not configured" },
        { status: 500 }
      );
    }

    const { image } = await request.json();
    if (!image) {
      return NextResponse.json(
        { error: "No image data provided" },
        { status: 400 }
      );
    }

    // Strip data URL prefix if present
    const base64Data = image.replace(/^data:image\/\w+;base64,/, "");

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash",
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    const result = await model.generateContent([
      SCAN_PROMPT,
      {
        inlineData: {
          mimeType: "image/jpeg",
          data: base64Data,
        },
      },
    ]);

    const text = result.response.text();
    const data = JSON.parse(text);

    return NextResponse.json(data);
  } catch (error) {
    console.error("Scan error:", error);
    return NextResponse.json(
      { error: "Failed to analyze image" },
      { status: 500 }
    );
  }
}
