/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // Sin rewrites — las Serverless Functions de Vercel están en /api/
  // y Next.js las enruta automáticamente.
  // No hay Flask, no hay Docker, no hay API_INTERNAL_URL.
}

module.exports = nextConfig
