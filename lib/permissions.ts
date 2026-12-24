import { UserRole } from './db'

export function canUpload(role: string): boolean {
  return ['super_admin', 'admin', 'decano'].includes(role)
}

export function canExport(role: string): boolean {
  return ['super_admin', 'admin', 'decano'].includes(role)
}

export function canManageUsers(role: string): boolean {
  return ['super_admin', 'admin'].includes(role)
}

export function canManageInstitutions(role: string): boolean {
  return role === 'super_admin'
}

export function isSuperAdmin(role: string): boolean {
  return role === 'super_admin'
}

export const ROLE_LABELS: Record<string, string> = {
  super_admin:  'Super Admin',
  admin:        'Administrador',
  decano:       'Decano',
  coordinador:  'Coordinador',
}

export const ROLE_COLORS: Record<string, string> = {
  super_admin: 'bg-purple-100 text-purple-800',
  admin:       'bg-blue-100 text-blue-800',
  decano:      'bg-indigo-100 text-indigo-800',
  coordinador: 'bg-slate-100 text-slate-700',
}
