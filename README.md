<p align="center">
  <img src="./assets/logo3.png" alt="MyDownloader" width="280" />
</p>

# MyDownloader

Aplicativo desktop simples e moderno para Windows construído com **Electron + React + Vite + TypeScript** para baixar vídeos e áudios do YouTube em **MP4** e **MP3**.

## Recursos

- **Temas Branco, Preto e Sistema** com sincronização automática ao tema do Windows.
- **Presets de qualidade** no dropdown:
  - **MP4 (Vídeo):** Melhor qualidade, 1080p (Full HD), 720p (HD), 480p.
  - **MP3 (Áudio):** 320 kbps (Alta), 192 kbps (Média), 128 kbps (Compacta).
- **Duas pastas de destino independentes:** escolha uma pasta para arquivos `.MP4` e outra para arquivos `.MP3` nas Configurações.
- **Progresso em tempo real:** barra de progresso, título do vídeo, velocidade, tempo restante, botão cancelar e atalho para abrir a pasta ao concluir.
- **Autocontido:** empacota `yt-dlp` e `ffmpeg` sem exigir configuração manual no `PATH`.

## Download

Baixe a versão mais recente (instalador Windows ou executável portátil `.exe`) diretamente na aba **[Releases](https://github.com/matiehusdev/MyDownloader---Baixar-v-deos-e-a-dios-doo-YouTube/releases)**.

## Desenvolvimento

Pré-requisito: **Node.js 20+**.

```powershell
npm install
npm run setup:bin
npm run dev
```

### Testes e Build

```powershell
npm run typecheck
npm test
npm run build:win
```

Os executáveis são gerados na pasta `release/`.
