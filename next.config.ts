import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ['obstacle-onward-pretzel.ngrok-free.dev'],
  reactCompiler: true,
  serverExternalPackages: [
    'hono-openapi',
    '@standard-community/standard-openapi',
    '@standard-community/standard-json',
  ],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        port: '',
        pathname: '/a/**',
      },
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
        port: '',
        pathname: '/u/**',
      }
    ],
  },
};

export default nextConfig;
