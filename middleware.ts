import { auth } from './auth'
import { NextResponse } from 'next/server'

export default auth((req) => {
  const { nextUrl, auth: session } = req
  const isLoggedIn = !!session?.user

  const isAuthRoute  = nextUrl.pathname.startsWith('/login') ||
                       nextUrl.pathname.startsWith('/register')
  const isAdminRoute = nextUrl.pathname.startsWith('/admin')
  const isApiAuth    = nextUrl.pathname.startsWith('/api/auth')
  // /api/predict es manejado por la Vercel Serverless Function Python
  const isApiPublic  = nextUrl.pathname.startsWith('/api/predict')

  if (isApiAuth || isApiPublic) return NextResponse.next()

  if (!isLoggedIn && !isAuthRoute) {
    return NextResponse.redirect(new URL('/login', nextUrl))
  }

  if (isLoggedIn && isAuthRoute) {
    return NextResponse.redirect(new URL('/', nextUrl))
  }

  if (isAdminRoute) {
    const role = session?.user?.role
    if (!role || !['super_admin', 'admin'].includes(role)) {
      return NextResponse.redirect(new URL('/', nextUrl))
    }
  }

  return NextResponse.next()
})

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.png$).*)'],
}
