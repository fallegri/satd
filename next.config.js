/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',

  async rewrites() {
    // NEXT_PUBLIC_API_URL se configura en Vercel apuntando al servicio Render.
    // En desarrollo local sin esa variable, apunta a Flask en localhost:5000.
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'

    return [
      {
        source: '/api/predict',
        destination: `${apiUrl}/api/predict`,
      },
      {
        source: '/api/export-pdf',
        destination: `${apiUrl}/api/export-pdf`,
      },
    ]
  },
}

module.exports = nextConfig
