'use client'
import { useSession } from 'next-auth/react'

interface RoleGuardProps {
  allowedRoles: string[]
  children: React.ReactNode
  fallback?: React.ReactNode
}

export default function RoleGuard({ allowedRoles, children, fallback = null }: RoleGuardProps) {
  const { data: session } = useSession()
  const role = session?.user?.role ?? ''
  if (!allowedRoles.includes(role)) return <>{fallback}</>
  return <>{children}</>
}
