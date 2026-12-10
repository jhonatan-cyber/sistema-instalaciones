/** @type {import('next').NextConfig} */
const nextConfig = {
  // Images
  images: {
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