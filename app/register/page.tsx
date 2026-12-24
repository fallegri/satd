'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface Institution { id: string; name: string }

const ROLES = [
  { value: 'admin',       label: 'Administrador',  desc: 'Gestión de usuarios y solicitudes' },
  { value: 'decano',      label: 'Decano',          desc: 'Acceso completo — carga y exportación' },
  { value: 'coordinador', label: 'Coordinador',     desc: 'Solo consulta — lectura del dashboard' },
]

export default function RegisterPage() {
  const router = useRouter()
  const [institutions, setInstitutions] = useState<Institution[]>([])
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    requestedRole: 'coordinador', institutionId: '',
  })
  const [error,   setError]   = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch('/api/auth/register')
      .then((r) => r.json())
      .then(setInstitutions)
      .catch(() => {})
  }, [])

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (form.password !== form.confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }
    if (form.password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.')
      return
    }

    setLoading(true)
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email:         form.email,
        name:          form.name,
        password:      form.password,
        requestedRole: form.requestedRole,
        institutionId: form.institutionId,
      }),
    })
    setLoading(false)

    if (res.ok) {
      setSuccess(true)
    } else {
      const data = await res.json()
      setError(data.error ?? 'Error al enviar la solicitud.')
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-10 max-w-md w-full text-center">
          <div className="text-5xl mb-4" aria-hidden="true">✅</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Solicitud enviada</h2>
          <p className="text-gray-600 text-sm mb-6">
            Tu solicitud fue recibida. Un administrador revisará tu cuenta y recibirás acceso una vez aprobada.
          </p>
          <Link href="/login" className="text-indigo-600 font-medium hover:underline text-sm">
            Volver al inicio de sesión
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-600 shadow-lg mb-4">
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Solicitar acceso</h1>
          <p className="text-sm text-gray-500 mt-1">Tu cuenta será revisada por un administrador</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1.5">Nombre completo</label>
              <input id="name" name="name" type="text" required value={form.name} onChange={handleChange} disabled={loading}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:opacity-50 transition"
                placeholder="Juan Pérez" />
            </div>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">Correo electrónico</label>
              <input id="email" name="email" type="email" required value={form.email} onChange={handleChange} disabled={loading}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:opacity-50 transition"
                placeholder="usuario@institucion.edu" />
            </div>
            <div>
              <label htmlFor="institutionId" className="block text-sm font-medium text-gray-700 mb-1.5">Institución</label>
              <select id="institutionId" name="institutionId" required value={form.institutionId} onChange={handleChange} disabled={loading}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:opacity-50 transition bg-white">
                <option value="">Selecciona tu institución</option>
                {institutions.map((i) => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="requestedRole" className="block text-sm font-medium text-gray-700 mb-1.5">Rol solicitado</label>
              <select id="requestedRole" name="requestedRole" value={form.requestedRole} onChange={handleChange} disabled={loading}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:opacity-50 transition bg-white">
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>{r.label} — {r.desc}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1.5">Contraseña</label>
              <input id="password" name="password" type="password" required value={form.password} onChange={handleChange} disabled={loading}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:opacity-50 transition"
                placeholder="Mínimo 8 caracteres" />
            </div>
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1.5">Confirmar contraseña</label>
              <input id="confirmPassword" name="confirmPassword" type="password" required value={form.confirmPassword} onChange={handleChange} disabled={loading}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:opacity-50 transition"
                placeholder="••••••••" />
            </div>

            {error && (
              <div role="alert" className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                <span aria-hidden="true" className="mt-0.5">⚠</span>
                {error}
              </div>
            )}

            <button type="submit" disabled={loading || !form.name || !form.email || !form.password || !form.institutionId}
              aria-busy={loading}
              className="w-full py-3 px-6 rounded-xl font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors text-sm mt-2">
              {loading ? 'Enviando solicitud...' : 'Solicitar acceso'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-gray-500 mt-6">
          ¿Ya tienes cuenta?{' '}
          <Link href="/login" className="text-indigo-600 font-medium hover:underline">Iniciar sesión</Link>
        </p>
      </div>
    </div>
  )
}
