"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const pathname = usePathname();

  return (
    <nav className="flex items-center justify-between px-4 py-3 border-b border-neon-green/20 bg-deep-black/90 backdrop-blur-sm">
      <Link href="/" className="text-neon-green font-bold text-lg tracking-widest neon-glow-green">
        STS://
      </Link>
      <div className="flex gap-4 text-sm">
        <Link
          href="/"
          className={`transition-colors ${
            pathname === "/" ? "text-neon-green neon-glow-green" : "text-gray-500 hover:text-neon-green"
          }`}
        >
          [SCAN]
        </Link>
        <Link
          href="/map"
          className={`transition-colors ${
            pathname.startsWith("/map") ? "text-neon-green neon-glow-green" : "text-gray-500 hover:text-neon-green"
          }`}
        >
          [MAP]
        </Link>
        <Link
          href="/guide"
          className={`transition-colors ${
            pathname === "/guide" ? "text-neon-green neon-glow-green" : "text-gray-500 hover:text-neon-green"
          }`}
        >
          [GUIDE]
        </Link>
      </div>
    </nav>
  );
}
