import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const projectDirectory = resolve(frontendDirectory, '..');
const phpCandidates = [
  process.env.XAMPP_PHP,
  'C:\\xampp\\php\\php.exe',
].filter(Boolean);
const phpExecutable = phpCandidates.find((candidate) => existsSync(candidate)) ?? 'php';
const viteExecutable = resolve(frontendDirectory, 'node_modules/vite/bin/vite.js');
const usePreview = process.argv[2] === 'preview';
const children = [];
let stopping = false;

if (!existsSync(viteExecutable)) {
  console.error('Vite não está instalado. Execute npm install em frontend antes de iniciar a aplicação.');
  process.exit(1);
}

if (!existsSync(resolve(projectDirectory, 'backend/config.local.php'))) {
  console.warn('Aviso: backend/config.local.php não existe. Copie o ficheiro de exemplo e configure a base de dados.');
}

function stop(exitCode) {
  if (stopping) return;
  stopping = true;
  process.exitCode = exitCode;
  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) child.kill();
  }
}

function start(command, args, options) {
  const child = spawn(command, args, { stdio: 'inherit', ...options });
  children.push(child);
  child.on('error', (error) => {
    console.error(`Não foi possível iniciar ${command}: ${error.message}`);
    stop(1);
  });
  child.on('exit', (code) => {
    if (!stopping) {
      if (code !== 0) console.error(`${command} terminou com código ${code ?? 'desconhecido'}.`);
      stop(code ?? 1);
    }
  });
  return child;
}

start(phpExecutable, [
  '-S', '127.0.0.1:8000',
  '-t', resolve(projectDirectory, 'backend/public'),
  resolve(projectDirectory, 'backend/public/router.php'),
], { cwd: projectDirectory });

start(process.execPath, [
  viteExecutable,
  ...(usePreview ? ['preview'] : []),
  '--host', '127.0.0.1',
], { cwd: frontendDirectory });

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
