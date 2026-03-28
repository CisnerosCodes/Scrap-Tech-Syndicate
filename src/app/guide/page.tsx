"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";

interface GuideSection {
  id: string;
  icon: string;
  title: string;
  subtitle: string;
  steps: { heading: string; detail: string }[];
  note?: string;
}

const GUIDES: GuideSection[] = [
  {
    id: "android",
    icon: "📱",
    title: "Android Devices",
    subtitle: "Phones & Tablets",
    steps: [
      {
        heading: "1. Remove all accounts",
        detail:
          "Go to Settings > Accounts (or Users & Accounts) and remove every Google Account. If you skip this, Factory Reset Protection (FRP) will lock the device for the next user.",
      },
      {
        heading: "2. Verify encryption",
        detail:
          "Most modern Android devices are encrypted by default. For older models, go to Settings > Security > Encrypt Phone before wiping.",
      },
      {
        heading: "3. Factory reset",
        detail:
          "Navigate to Settings > System > Reset options > Erase all data (factory reset). Confirm and wait for the process to complete.",
      },
      {
        heading: "4. Verify",
        detail:
          'The device should reboot to the "Welcome" setup screen. It is now a blank slate, ready for a new owner.',
      },
    ],
    note: "Check for SD cards and SIM cards in the physical slots before handing off the device.",
  },
  {
    id: "pc",
    icon: "💻",
    title: "PCs & Laptops",
    subtitle: "Hard Drive Wipe (DBAN Method)",
    steps: [
      {
        heading: "1. Create a bootable USB",
        detail:
          "Download DBAN (Darik's Boot and Nuke) and burn it to a USB drive using a tool like Rufus or balenaEtcher.",
      },
      {
        heading: "2. Boot from USB",
        detail:
          "Plug the USB into the target PC. Power on and tap F2, F12, or Del to enter the Boot Menu. Select the USB drive.",
      },
      {
        heading: "3. Select the wipe method",
        detail:
          "Once DBAN loads, select the target drive and choose the DoD 5220.22-M standard. This overwrites the drive multiple times.",
      },
      {
        heading: "4. Run the wipe",
        detail:
          "Start the process and wait for it to complete. This makes data recovery virtually impossible on magnetic drives (HDDs).",
      },
    ],
    note: "For SSDs, do NOT use DBAN — it causes unnecessary wear. Instead, use the manufacturer's Secure Erase utility (Samsung Magician, Intel SSD Toolbox, etc.).",
  },
  {
    id: "voip",
    icon: "📞",
    title: "VoIP Phones",
    subtitle: "Cisco IP Phone Factory Reset",
    steps: [
      {
        heading: "1. Disconnect power",
        detail:
          "Unplug the PoE (Power over Ethernet) cable or external power brick from the phone.",
      },
      {
        heading: "2. Hold # during boot",
        detail:
          "Plug the power back in. While the phone is booting, press and hold the # key.",
      },
      {
        heading: "3. Wait for the signal",
        detail:
          "Keep holding # until the Headset, Mute, and Speaker buttons flash amber. Then release the # key.",
      },
      {
        heading: "4. Enter the reset code",
        detail:
          "Immediately dial: 1 2 3 4 5 6 7 8 9 * 0 #",
      },
      {
        heading: "5. Complete the reset",
        detail:
          'The phone will flash and begin a deep factory reset. If prompted to save network settings, choose "No".',
      },
    ],
    note: "These phones often store call logs and network credentials. Always reset before redeploying or recycling.",
  },
  {
    id: "network",
    icon: "📟",
    title: "Network Equipment",
    subtitle: "Cisco Switches & Routers",
    steps: [
      {
        heading: "1. Access the console",
        detail:
          "Connect via console cable (RJ-45 to USB) and open a terminal (PuTTY, screen, etc.). Enter privileged exec mode with: enable",
      },
      {
        heading: "2. Erase the configuration",
        detail:
          "Run: write erase — This clears the startup configuration and any saved credentials.",
      },
      {
        heading: "3. Delete VLAN data (recommended)",
        detail:
          "Run: delete flash:vlan.dat — This removes VLAN assignments that could leak network topology info.",
      },
      {
        heading: "4. Reload",
        detail:
          'Type: reload — When prompted "Save changes?", type No. The device will reboot to factory defaults.',
      },
    ],
  },
];

function GuideContent() {
  const searchParams = useSearchParams();
  const scrollTo = searchParams.get("section");
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (scrollTo && sectionRefs.current[scrollTo]) {
      sectionRefs.current[scrollTo]?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [scrollTo]);

  return (
    <div className="flex-1 flex flex-col max-w-2xl mx-auto w-full px-4 py-6">
      <h1 className="text-neon-green text-xl tracking-widest neon-glow-green mb-2">
        {"// DATA WIPE GUIDE"}
      </h1>
      <p className="text-gray-400 text-sm mb-6">
        Step-by-step instructions to completely sanitize your devices before recycling, donating, or repurposing. No data left behind.
      </p>

      {/* Quick nav */}
      <div className="flex flex-wrap gap-2 mb-6">
        {GUIDES.map((g) => (
          <a
            key={g.id}
            href={`#${g.id}`}
            onClick={(e) => {
              e.preventDefault();
              sectionRefs.current[g.id]?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className={`px-3 py-1 text-xs rounded border transition-colors ${
              scrollTo === g.id
                ? "border-neon-green text-neon-green bg-neon-green/10"
                : "border-gray-600 text-gray-400 hover:text-neon-green hover:border-neon-green/50"
            }`}
          >
            {g.icon} {g.title}
          </a>
        ))}
      </div>

      {/* Guide sections */}
      <div className="space-y-8">
        {GUIDES.map((guide) => (
          <div
            key={guide.id}
            ref={(el) => { sectionRefs.current[guide.id] = el; }}
            id={guide.id}
            className="p-4 bg-charcoal/50 border border-neon-green/20 rounded space-y-4 scroll-mt-4"
          >
            <div>
              <h2 className="text-neon-green text-lg font-bold">
                {guide.icon} {guide.title}
              </h2>
              <div className="text-gray-500 text-xs">{guide.subtitle}</div>
            </div>

            <div className="space-y-3">
              {guide.steps.map((step, i) => (
                <div key={i} className="pl-3 border-l-2 border-neon-green/30">
                  <div className="text-neon-green text-sm font-bold">{step.heading}</div>
                  <div className="text-gray-300 text-sm mt-0.5">{step.detail}</div>
                </div>
              ))}
            </div>

            {guide.note && (
              <div className="p-3 bg-terminal-amber/10 border border-terminal-amber/30 rounded text-terminal-amber text-xs">
                <span className="font-bold">Note:</span> {guide.note}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Final reminder */}
      <div className="mt-6 p-3 bg-hot-pink/10 border border-hot-pink/30 rounded text-hot-pink text-xs">
        Always double-check physical slots for SD cards, SIM cards, and USB drives before handing off any device.
      </div>
    </div>
  );
}

export default function GuidePage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center text-neon-green font-mono text-sm animate-pulse">
          {"> LOADING GUIDE..."}
        </div>
      }
    >
      <GuideContent />
    </Suspense>
  );
}
