import type { NextConfig } from "next";

// Machine-specific hosts live in .env.local (gitignored), comma-separated.
function devOriginsFromEnv(): string[] {
  return (process.env.ALLOWED_DEV_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

const nextConfig: NextConfig = {
  // The dev server only serves its scripts to localhost unless the host is
  // listed here. A tablet on the LAN otherwise gets the HTML and stays on
  // the server-rendered "Loading..." shell. The patterns below are private
  // ranges, not a particular machine.
  allowedDevOrigins: [
    ...devOriginsFromEnv(),
    // 127.0.0.1 is a different host than localhost. Without it the HTML
    // loads and the client scripts are refused, so the page stays on Loading.
    "127.0.0.1",
    "26.*.*.*",
    "10.*.*.*",
    "192.168.*.*",
    "172.*.*.*",
  ],
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
