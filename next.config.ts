import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Configure headers for SharedArrayBuffer (required for Stockfish WASM)
  async headers() {
    return [
      {
        // Apply COOP/COEP headers to all routes
        source: '/(.*)',
        headers: [
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin',
          },
          {
            key: 'Cross-Origin-Embedder-Policy',
            value: 'require-corp',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
