import { NextResponse, type NextRequest } from 'next/server';

import { SESSION_COOKIE } from './lib/constants';

// A quick first check: anyone without a sign-in cookie goes to the login page.
// It does not prove the cookie is genuine. Every page and action verifies the
// session again with requireAdmin().
export function proxy(request: NextRequest) {
  if (
    !request.cookies.has(SESSION_COOKIE) &&
    request.nextUrl.pathname !== '/login'
  )
    return NextResponse.redirect(new URL('/login', request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
