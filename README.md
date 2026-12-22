<p align="center">
  <img src="./assets/logo3.png" alt="MyDownloader" width="280" />
</p>

# MyDownloader

Aplicativo desktop simples e moderno para Windows construído com **Electron + React + Vite + TypeScript** para baixar vídeos e áudios do **YouTube**, **Instagram** e **TikTok**.

## Recursos

- **Suporte a 3 plataformas com abas e detecção automática:**
  - **YouTube:** MP4 (Melhor qualidade, 1080p, 720p, 480p) e MP3 (320, 192 e 128 kbps).
  - **Instagram:** Reels, Posts, TV e Stories em MP4 (Melhor qualidade).
  - **TikTok:** Vídeos padrão e links curtos (`vm.tiktok.com` / `vt.tiktok.com`) em MP4 (Melhor qualidade).
- **Troca automática de aba:** colar um link de outra plataforma seleciona a aba correspondente automaticamente.
- **Organização automática de pastas:**
  - **Pasta MP4:** cria subpastas automáticas `YouTube/`, `Instagram/` e `TikTok/`.
  - **Pasta MP3:** salva diretamente na pasta de áudios configurada.
- **Cookies do navegador (opcional):** suporte nas Configurações (`Chrome`, `Edge`, `Firefox`) para Stories e conteúdos do Instagram que exigirem login.
- **Temas Branco, Preto e Sistema** com sincronização automática ao tema do Windows.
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
