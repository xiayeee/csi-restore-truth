const { spawn } = require('node:child_process');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const child = spawn(process.execPath, ['backend/src/server.js'], {
  cwd: root,
  env: { ...process.env, PORT: process.env.PORT || '3000', SERVE_FRONTEND: 'true' },
  stdio: 'inherit',
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => child.kill(signal));
}

child.on('exit', (code) => process.exit(code ?? 0));

