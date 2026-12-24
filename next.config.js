/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',

  async rewrites() {
    // API_URL se lee en el servidor de Next.js (no en el cliente).
    // En Vercel: configurar NEXT_PUBLIC_API_URL en Environment Variables.
    // En desarrollo local: http://localhost:5000
    const apiUrl =
      process.env.NEXT_PUBLIC_API_URL ||
      process.env.API_URL ||
      'http://localhost:5000'

    return [
      {
        source: '/api/predict',
        destination: `${apiUrl}/api/predict`,
      },
    ]
  },
}

module.exports = nextConfig
