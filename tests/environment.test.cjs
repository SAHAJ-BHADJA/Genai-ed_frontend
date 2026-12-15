const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(relative, env, hostname) {
  const source = fs.readFileSync(require.resolve(relative), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const exports = {};
  vm.runInNewContext(code, { exports, URL, process: { env }, ...(hostname ? { window: { location: { hostname } } } : {}) });
  return exports;
}

const { validateEnvironment } = load('../lib/environment.ts', {});
const dev = { appEnv: 'dev', expectedProjectRef: 'dev-ref', productionProjectRef: 'prod-ref', supabaseUrl: 'https://dev-ref.supabase.co' };

test('dev credentials cannot point at the production database', () => {
  assert.throws(() => validateEnvironment({ ...dev, expectedProjectRef: 'prod-ref', supabaseUrl: 'https://prod-ref.supabase.co' }), /wrong environment/);
});
test('database URL substitution is rejected', () => {
  assert.throws(() => validateEnvironment({ ...dev, supabaseUrl: 'https://prod-ref.supabase.co' }), /does not match/);
});
test('dev and production accept their own database only', () => {
  validateEnvironment(dev);
  validateEnvironment({ ...dev, appEnv: 'production', expectedProjectRef: 'prod-ref', supabaseUrl: 'https://prod-ref.supabase.co' });
  assert.throws(() => validateEnvironment({ ...dev, appEnv: 'production' }), /wrong environment/);
});
test('hosted browser fails closed when backend config is absent or local', () => {
  for (const env of [{}, { NEXT_PUBLIC_BACKEND_BASE_REMOTE: 'http://127.0.0.1:8000' }]) {
    assert.throws(() => load('../lib/backend.ts', env, 'dev.example.com').getBackendBase(), /Set NEXT_PUBLIC_BACKEND_BASE_REMOTE/);
  }
});
test('local browser stays local and hosted browser uses explicit backend', () => {
  assert.equal(load('../lib/backend.ts', {}, 'localhost').getBackendBase(), 'http://127.0.0.1:8000');
  assert.equal(load('../lib/backend.ts', { NEXT_PUBLIC_BACKEND_BASE_REMOTE: 'https://dev-api.example.com' }, 'dev.example.com').getBackendBase(), 'https://dev-api.example.com');
});
