/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // Sin rewrites — el cliente llama directamente a la API en Render
  // usando NEXT_PUBLIC_API_URL (incrustada en el bundle durante el build).
}

module.exports = nextConfig
