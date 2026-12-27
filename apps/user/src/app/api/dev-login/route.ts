import { configuredDemoAccounts, demoLoginEnabled, isLoopbackUrl } from '@/lib/demo-login-config';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function denied(request: Request): Response | null {
  if (!demoLoginEnabled()) return Response.json({ detail: '사용할 수 없는 경로입니다.' }, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  if (!isLoopbackUrl(request.url)) return Response.json({ detail: '로컬 개발 환경에서만 사용할 수 있습니다.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  return null;
}

export async function GET(request: Request) {
  const rejection = denied(request);
  if (rejection) return rejection;
  const accounts = configuredDemoAccounts().map(({ id, label }) => ({ id, label }));
  return Response.json({ accounts }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request) {
  const rejection = denied(request);
  if (rejection) return rejection;
  // Next.js can use the bind address in request.url even when the browser uses localhost.
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  if (!origin || !isLoopbackUrl(origin) || origin !== url.protocol + '//' + request.headers.get('host')
      || new URL(origin).port !== url.port) {
    return Response.json({ detail: '허용되지 않은 요청 출처입니다.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    return Response.json({ detail: 'JSON 요청이 필요합니다.' }, { status: 415, headers: { 'Cache-Control': 'no-store' } });
  }
  let body: unknown;
  try { body = await request.json(); }
  catch { return Response.json({ detail: '요청 내용을 확인해주세요.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } }); }
  const id = body && typeof body === 'object' && 'id' in body ? body.id : undefined;
  const account = configuredDemoAccounts().find(candidate => candidate.id === id);
  if (!account) return Response.json({ detail: '선택할 수 없는 데모 계정입니다.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
  const backend = process.env.BACKEND_URL ?? 'http://localhost:8081';
  if (!isLoopbackUrl(backend)) return Response.json({ detail: '로컬 백엔드 설정이 필요합니다.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  try {
    const upstream = await fetch(new URL('/api/user/auth/login', backend), {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ email: account.email, password: account.password }), cache: 'no-store', signal: AbortSignal.timeout(10000),
    });
    if (!upstream.ok) return Response.json({ detail: '데모 계정으로 로그인하지 못했습니다. 계정 상태와 로컬 설정을 확인해주세요.' }, {
      status: [401, 403].includes(upstream.status) ? upstream.status : 502, headers: { 'Cache-Control': 'no-store' },
    });
    const token: unknown = await upstream.json();
    if (!token || typeof token !== 'object' || !('accessToken' in token) || typeof token.accessToken !== 'string'
      || !('expiresIn' in token) || typeof token.expiresIn !== 'number') throw new Error('Invalid token response');
    const cookie = upstream.headers.getSetCookie().find(value => value.startsWith('portal_user_refresh='));
    if (!cookie) throw new Error('Missing session cookie');
    const headers = new Headers({ 'Cache-Control': 'no-store' });
    headers.append('Set-Cookie', cookie);
    return Response.json({ accessToken: token.accessToken, tokenType: 'Bearer', expiresIn: token.expiresIn }, { headers });
  } catch {
    return Response.json({ detail: '사용자 인증 서버에 연결하지 못했습니다.' }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}
