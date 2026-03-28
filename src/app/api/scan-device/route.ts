import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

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

function buildPrompt(specs: DeviceSpecs): string {
  return `You are a cynical, street-smart hardware fence and tech appraiser operating in a dystopian cyberpunk sprawl. A runner just jacked into your terminal and uploaded their device specs for appraisal. Analyze these hardware specifications and return ONLY a valid JSON object with this exact structure:
{
  "deviceName": "String — use the USER-REPORTED DEVICE NAME below if provided, otherwise identify the device as precisely as possible from the specs (e.g., 'Samsung Galaxy S23', 'MacBook Pro M2', 'Dell XPS 15')",
  "condition": "String (Brief, gritty assessment inferred from hardware generation, RAM, GPU, core count, etc.)",
  "verdict": "String (Must be exactly 'REVIVE', 'SALVAGE', or 'RECYCLE')",
  "salvageableParts": ["Array of Strings — list components worth extracting or reusing based on detected hardware"],
  "carbonSavedKg": Number (Estimated CO2 offset if this device is repurposed instead of trashed),
  "actionPlan": "String (1-2 punchy, street-smart sentences on what to do with this device)"
}

DEVICE SPECS:
- User-Reported Device: ${specs.selectedDevice ?? "not provided — infer from specs below"}
- User Agent: ${specs.userAgent}
- CPU Cores: ${specs.hardwareConcurrency ?? "unknown"}
- RAM: ${specs.deviceMemory ? specs.deviceMemory + " GB" : "unknown"}
- GPU: ${specs.gpu ?? "unknown"}
- Screen: ${specs.screenWidth}x${specs.screenHeight} @ ${specs.devicePixelRatio}x
- Storage Quota: ${specs.storageQuotaGB ? "~" + specs.storageQuotaGB + " GB (browser-reported, roughly 60% of actual disk)" : "unknown"}
- Platform: ${specs.platform}
- Connection: ${specs.connectionType ?? "unknown"}

Rules:
- verdict MUST be exactly one of: REVIVE, SALVAGE, or RECYCLE
- carbonSavedKg must be a number, not a string
- salvageableParts must be an array of strings
- Return ONLY valid JSON. No markdown, no backticks (\`\`\`), no conversational text.`;
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY not configured" },
        { status: 500 }
      );
    }

    const specs: DeviceSpecs = await request.json();
    if (!specs.userAgent) {
      return NextResponse.json(
        { error: "No device specs provided" },
        { status: 400 }
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-3-flash-preview",
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    const result = await model.generateContent([buildPrompt(specs)]);

    const text = result.response.text();
    const data = JSON.parse(text);

    return NextResponse.json(data);
  } catch (error) {
    console.error("Device scan error:", error);
    return NextResponse.json(
      { error: "Failed to analyze device specs" },
      { status: 500 }
    );
  }
}
