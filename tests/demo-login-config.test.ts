import test from 'node:test';
import assert from 'node:assert/strict';

const { demoLoginEnabled, configuredDemoAccounts, isLoopbackUrl } = await import(new URL('../apps/user/src/lib/demo-login-config.ts', import.meta.url).href) as typeof import('../apps/user/src/lib/demo-login-config');

const environment = {
  NODE_ENV: 'development', PORTAL_DEMO_LOGIN: 'true', PORTAL_DEMO_OWNER_EMAIL: 'demo@example.invalid',
  PORTAL_DEMO_OWNER_PASSWORD: 'fake-test-only-password',
};

test('demo accounts require an explicit flag and a development process', () => {
  assert.equal(demoLoginEnabled(environment), true);
  for (const NODE_ENV of ['production', 'test', '']) {
    assert.equal(demoLoginEnabled({ ...environment, NODE_ENV }), false);
    assert.deepEqual(configuredDemoAccounts({ ...environment, NODE_ENV }), []);
  }
  assert.equal(demoLoginEnabled({ ...environment, PORTAL_DEMO_LOGIN: 'false' }), false);
  assert.equal(demoLoginEnabled({ NODE_ENV: 'development' }), false);
});

test('only complete fixed account definitions become demo options', () => {
  assert.deepEqual(configuredDemoAccounts(environment).map(({ id, label }) => ({ id, label })), [{ id: 'owner', label: '데모 등록자' }]);
  assert.deepEqual(configuredDemoAccounts({ ...environment, PORTAL_DEMO_OWNER_PASSWORD: '' }), []);
});

test('demo connections accept only loopback http addresses without embedded credentials', () => {
  for (const url of ['http://localhost:18081', 'http://127.0.0.1:3001', 'http://[::1]:3001']) assert.equal(isLoopbackUrl(url), true);
  for (const url of ['https://example.com', 'http://localhost.evil.test', 'http://192.168.1.2', 'file:///tmp', 'http://user:secret@localhost', 'invalid']) assert.equal(isLoopbackUrl(url), false);
});
