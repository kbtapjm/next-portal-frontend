type Environment = Readonly<Record<string, string | undefined>>;
export type DemoAccount = { id: string; label: string; email: string; password: string };

export function demoLoginEnabled(environment: Environment = process.env): boolean {
  return environment.NODE_ENV === 'development' && environment.PORTAL_DEMO_LOGIN === 'true';
}

export function isLoopbackUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
      && ['localhost', '127.0.0.1', '[::1]', '::1'].includes(url.hostname);
  } catch { return false; }
}

export function configuredDemoAccounts(environment: Environment = process.env): DemoAccount[] {
  if (!demoLoginEnabled(environment)) return [];
  const definitions = [
    { id: 'owner', label: '데모 등록자', prefix: 'PORTAL_DEMO_OWNER' },
    { id: 'reader', label: '데모 조회자', prefix: 'PORTAL_DEMO_READER' },
  ];
  return definitions.flatMap(({ id, label, prefix }) => {
    const email = environment[`${prefix}_EMAIL`]?.trim();
    const password = environment[`${prefix}_PASSWORD`];
    return email && password ? [{ id, label, email, password }] : [];
  });
}
