/** @type {import('next').NextConfig} */
const nextConfig = {
  // Images - optimized for PWA
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },

  allowedDevOrigins: ['**'],

  // Compression
  compress: true,
}

export default nextConfig