import { NextResponse, type NextRequest } from 'next/server';

export async function proxy(request: NextRequest) {
  const sessionToken = request.cookies.get('fitmentor-session')?.value;

  const protectedPaths = ['/profile', '/coach'];
  const isProtected = protectedPaths.some(p =>
    request.nextUrl.pathname.startsWith(p)
  );

  const authPaths = ['/auth/login', '/auth/signup'];
  const isAuthPath = authPaths.some(p =>
    request.nextUrl.pathname.startsWith(p)
  );

  if (isProtected && !sessionToken) {
    const url = request.nextUrl.clone();
    url.pathname = '/auth/login';
    return NextResponse.redirect(url);
  }

  if (isAuthPath && sessionToken) {
    const url = request.nextUrl.clone();
    url.pathname = '/profile';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/profile/:path*',
    '/coach/:path*',
    '/auth/:path*',
  ],
};
