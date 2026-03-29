import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const SCAN_PROMPT = `You are a cynical, street-smart hardware fence and tech appraiser operating in a dystopian cyberpunk sprawl. Analyze this image of discarded technology and return ONLY a valid JSON object with this exact structure:
{
  "deviceName": "String (e.g., 'NVIDIA RTX 3070', 'Dell Optiplex Motherboard', 'Generic Deck')",
  "condition": "String (Brief, gritty visual assessment)",
  "verdict": "String (Must be exactly 'REVIVE', 'SALVAGE', or 'RECYCLE')",
  "salvageableParts": ["Array of Strings (e.g., ['RAM', 'Fans', 'Heatsink'])"],
  "carbonSavedKg": Number (Estimated CO2 offset if repurposed instead of trashed),
  "actionPlan": "String (1-2 punchy, street-smart sentences on what to do. e.g., 'Wipe the drive and install Ubuntu Server for a homelab node. Keep it off the corporate grid.')",
  "confidencePercent": Number (0-100, your confidence in this appraisal based on image clarity, how identifiable the hardware is, and whether you can read model numbers or labels)
}

Rules:
- verdict MUST be exactly one of: REVIVE, SALVAGE, or RECYCLE
- carbonSavedKg must be a number, not a string
- salvageableParts must be an array of strings
- confidencePercent must be a number 0-100. Score HIGHER (75-95) for clear images with visible model numbers/labels. Score LOWER (30-60) for blurry images, generic hardware, or when you're guessing. Never score 100 — visual appraisal always has uncertainty.
- Return ONLY valid JSON. No markdown, no backticks (\`\`\`), no conversational text.`;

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
      model: "gemini-3-flash-preview",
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
