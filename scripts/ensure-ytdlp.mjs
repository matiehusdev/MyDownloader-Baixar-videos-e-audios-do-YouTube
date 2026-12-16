import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TARGET_DIR = path.resolve(__dirname, '..', 'resources', 'bin');
const TARGET_FILE = path.join(TARGET_DIR, 'yt-dlp.exe');
const DOWNLOAD_URL =
  'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe';

async function main() {
  if (fs.existsSync(TARGET_FILE) && fs.statSync(TARGET_FILE).size > 1_000_000) {
    console.log(`[setup:bin] yt-dlp.exe já está presente em ${TARGET_FILE}`);
    return;
  }

  fs.mkdirSync(TARGET_DIR, { recursive: true });
  console.log(`[setup:bin] Baixando yt-dlp.exe de ${DOWNLOAD_URL}...`);

  const response = await fetch(DOWNLOAD_URL, { redirect: 'follow' });
  if (!response.ok) {
    throw new Error(
      `Falha ao baixar yt-dlp.exe: HTTP ${response.status} ${response.statusText}`,
    );
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < 1_000_000) {
    throw new Error('Arquivo yt-dlp.exe baixado parece inválido ou incompleto.');
  }

  const tempFile = `${TARGET_FILE}.tmp`;
  fs.writeFileSync(tempFile, buffer);
  fs.renameSync(tempFile, TARGET_FILE);
  console.log(
    `[setup:bin] yt-dlp.exe salvo com sucesso (${(buffer.length / (1024 * 1024)).toFixed(1)} MB).`,
  );
}

main().catch((err) => {
  console.error('[setup:bin] Erro:', err);
  process.exit(1);
});
