# Command Center — App Instalável (Tauri)

Transforma o sistema Next.js em um app nativo para **Mac** e **Windows**,
distribuído por link direto — sem App Store, sem Windows Shop.

---

## O que o usuário final recebe

| Plataforma | Arquivo | Tamanho aprox. |
|------------|---------|----------------|
| macOS (Apple Silicon) | `Command Center_1.0.0_aarch64.dmg` | ~8 MB |
| macOS (Intel) | `Command Center_1.0.0_x64.dmg` | ~8 MB |
| Windows | `Command Center_1.0.0_x64-setup.exe` | ~4 MB |

O usuário clica no link → baixa → instala → aparece no Dock/Menu Iniciar.

---

## Pré-requisitos (uma vez só)

### 1. Rust
```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source "$HOME/.cargo/env"
```

### 2. Dependências do sistema

**macOS:**
```bash
xcode-select --install
```

**Windows:**
- Instale o [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
- Marque: "Desktop development with C++"
- Instale o [WebView2](https://developer.microsoft.com/microsoft-edge/webview2/) (já vem no Windows 11)

### 3. Dependências Node
```bash
npm install
```

---

## Configurar o logo final

1. Exporte o logo do Canva como **PNG 1024×1024** (fundo transparente ou escuro)
2. Coloque o arquivo na raiz do projeto como `logo.png`
3. Gere todos os ícones automaticamente:

```bash
chmod +x generate-icons.sh
./generate-icons.sh logo.png
```

---

## Rodar em modo desenvolvimento

Abre o app nativo com hot-reload (Next.js + Tauri juntos):

```bash
npm run tauri:dev
```

---

## Gerar o instalador

### Mac (Apple Silicon — M1/M2/M3)
```bash
npm run tauri:build:mac
```
Saída: `src-tauri/target/aarch64-apple-darwin/release/bundle/dmg/`

### Mac (Intel)
```bash
npm run tauri:build:mac-intel
```

### Windows
```bash
npm run tauri:build:windows
```
Saída: `src-tauri/target/x86_64-pc-windows-msvc/release/bundle/nsis/`

### Todos de uma vez
```bash
npm run tauri:build
```

---

## Distribuição sem loja

Após o build, você tem o arquivo `.dmg` (Mac) ou `.exe` (Windows).

**Opções de distribuição:**

### Google Drive / OneDrive
Sobe o arquivo, gera link público — usuário baixa e instala.

### GitHub Releases (gratuito, recomendado)
```bash
# Crie uma release no GitHub e suba os instaladores
# O link fica: github.com/seu-usuario/command-center/releases
```

### S3 / Cloudflare R2
Para um link próprio como `download.provision.com.br/CommandCenter.dmg`

---

## Aviso — assinatura de código

Sem assinatura, o sistema operacional vai exibir um aviso na primeira instalação:

**macOS:** "App de desenvolvedor não identificado"
→ O usuário clica com botão direito → Abrir → Confirma uma vez

**Windows:** "Windows protegeu seu PC"
→ Clica em "Mais informações" → "Executar assim mesmo"

Para uso pessoal/interno isso é aceitável. Para distribuição pública,
considere adquirir um certificado de assinatura de código (~$100-300/ano).

---

## Estrutura do projeto com Tauri

```
command-center/
├── src/                    ← Next.js (frontend)
├── src-tauri/
│   ├── src/
│   │   ├── main.rs         ← entry point
│   │   └── lib.rs          ← lógica do app
│   ├── icons/              ← ícones para Mac e Windows
│   ├── tauri.conf.json     ← configuração do app
│   ├── Cargo.toml          ← dependências Rust
│   └── build.rs
├── generate-icons.sh       ← script para gerar ícones
├── package.json            ← scripts npm + tauri
└── next.config.mjs         ← configurado para export estático
```
