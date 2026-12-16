import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "@prisma/adapter-libsql",
    "@libsql/client",
    "libsql",
  ],
  // pengaturan lama tetap di sini
  
// Fix: '#' in folder name causes null byte in @vercel/nft file tracing.
  // Setting outputFileTracingRoot to the project dir prevents the upstream lockfile scan.
  outputFileTracingRoot: path.resolve(__dirname),
  experimental: {
    serverActions: {
      allowedOrigins: ['localhost:3000'],
    },
  },
};

export default nextConfig;
