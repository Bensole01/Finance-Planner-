import { access, rename } from 'node:fs/promises';
import { spawn } from 'node:child_process';

const redirectsPath = new URL('../dist/_redirects', import.meta.url);
const redirectsBackupPath = new URL('../.workers-redirects-backup', import.meta.url);

const exists = async (path) => {
  try {
    await access(path);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
};

if (await exists(redirectsBackupPath)) {
  throw new Error('Found a stale Workers redirect backup; restore it before deploying.');
}

let redirectsMoved = false;
try {
  if (await exists(redirectsPath)) {
    await rename(redirectsPath, redirectsBackupPath);
    redirectsMoved = true;
  }

  const result = await new Promise((resolve, reject) => {
    const deploy = spawn('npx', ['wrangler', 'deploy'], { stdio: 'inherit' });
    deploy.once('error', reject);
    deploy.once('close', (code, signal) => resolve({ code, signal }));
  });

  if (result.signal) throw new Error(`Wrangler deploy terminated by ${result.signal}.`);
  if (result.code !== 0) process.exitCode = result.code ?? 1;
} finally {
  if (redirectsMoved) await rename(redirectsBackupPath, redirectsPath);
}
