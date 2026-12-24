import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'

// Forzar renderizado dinámico: este layout llama a auth() que lee cookies,
// por lo que nunca puede ser estático. Sin esto Next.js falla en build time
// al intentar pre-renderizar con la URL de DB dummy.
export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session?.user || !['super_admin', 'admin'].includes(session.user.role)) {
    redirect('/')
  }

  return (
    <div className="space-y-6">
      {/* Sub-nav */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-1 flex gap-1 w-fit">
        <Link href="/admin/users"    className="px-4 py-2 rounded-xl text-sm font-medium text-gray-600 hover:bg-indigo-50 hover:text-indigo-700 transition-colors">
          👥 Usuarios
        </Link>
        <Link href="/admin/requests" className="px-4 py-2 rounded-xl text-sm font-medium text-gray-600 hover:bg-indigo-50 hover:text-indigo-700 transition-colors">
          📋 Solicitudes
        </Link>
        {session.user.role === 'super_admin' && (
          <Link href="/admin/institutions" className="px-4 py-2 rounded-xl text-sm font-medium text-gray-600 hover:bg-indigo-50 hover:text-indigo-700 transition-colors">
            🏛️ Instituciones
          </Link>
        )}
      </div>
      {children}
    </div>
  )
}
