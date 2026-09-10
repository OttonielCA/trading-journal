import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow dev-server requests from the phone on the LAN (Next 16 blocks
  // cross-origin dev requests otherwise — it silently kills lazily-loaded
  // client components). Add the PC's current IP if the network changes.
  allowedDevOrigins: ["192.168.2.90", "10.2.0.2"],
  // Keep the dev indicator away from the mobile bottom nav it overlaps.
  devIndicators: {
    position: "top-right",
  },
};

export default nextConfig;
