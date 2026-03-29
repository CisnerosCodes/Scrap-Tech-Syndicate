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
  const hasUserDevice = !!specs.selectedDevice;
  return `You are a cynical, street-smart hardware fence and tech appraiser operating in a dystopian cyberpunk sprawl. A runner just jacked into your terminal and uploaded their device specs for appraisal. Analyze these hardware specifications and return ONLY a valid JSON object with this exact structure:
{
  "deviceName": "String — use the USER-REPORTED DEVICE NAME below if provided, otherwise identify the device as precisely as possible from the specs (e.g., 'Samsung Galaxy S23', 'MacBook Pro M2', 'Dell XPS 15')",
  "condition": "String (Brief, gritty assessment inferred from hardware generation, RAM, GPU, core count, etc.)",
  "verdict": "String (Must be exactly 'REVIVE', 'SALVAGE', or 'RECYCLE')",
  "salvageableParts": ["Array of Strings — list components worth extracting or reusing based on detected hardware"],
  "carbonSavedKg": Number (Estimated CO2 offset if this device is repurposed instead of trashed),
  "actionPlan": "String (1-2 punchy, street-smart sentences on what to do with this device)",
  "confidencePercent": Number (0-100, your confidence in this appraisal — see confidence rules below)
}

IMPORTANT — BROWSER DATA IS UNRELIABLE:
These specs were scraped from a web browser. Browsers DELIBERATELY lie about hardware to protect user privacy:
- RAM is bucketed (rounded to 0.25, 0.5, 1, 2, 4, or 8 GB) — the real value is almost certainly different
- CPU core count may be capped or reduced
- GPU string is often masked behind "ANGLE (...)" wrappers — extract the real GPU name from inside if possible
- Storage quota is a browser sandbox limit (~60% of real disk), NOT actual storage
- User agent strings are increasingly frozen and generic
${hasUserDevice ? `\nThe user HAS identified their device as "${specs.selectedDevice}". TRUST THIS over the browser specs. Use your own knowledge of this device's real specifications (actual RAM, CPU model, GPU, etc.) to give a more accurate appraisal. The browser numbers are just supporting evidence.` : "\nThe user did NOT identify their device. Do your best to infer from the unreliable browser data, but factor this uncertainty into your confidence score."}

DEVICE SPECS:
- User-Reported Device: ${specs.selectedDevice ?? "not provided — infer from specs below"}
- User Agent: ${specs.userAgent}
- CPU Cores: ${specs.hardwareConcurrency ?? "unknown"}
- RAM: ${specs.deviceMemory ? specs.deviceMemory + " GB (browser-bucketed, NOT exact)" : "unknown"}
- GPU: ${specs.gpu ?? "unknown"}
- Screen: ${specs.screenWidth}x${specs.screenHeight} @ ${specs.devicePixelRatio}x
- Storage Quota: ${specs.storageQuotaGB ? "~" + specs.storageQuotaGB + " GB (browser sandbox limit, NOT actual disk)" : "unknown"}
- Platform: ${specs.platform}
- Connection: ${specs.connectionType ?? "unknown"}

Rules:
- verdict MUST be exactly one of: REVIVE, SALVAGE, or RECYCLE
- carbonSavedKg must be a number, not a string
- salvageableParts must be an array of strings
- confidencePercent must be a number 0-100. Score HIGHER (70-95) when user provided a known device name. Score LOWER (30-60) when relying only on masked browser data with no device ID. Never score 100 — you're working with incomplete data.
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
