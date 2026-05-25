# ntsc-web

A web application for applying NTSC/VHS video effects in the browser. Built with WebAssembly and React.

This is a web port of [ntsc-rs](https://github.com/valadaptive/ntsc-rs).

## Features

- Real-time NTSC effect preview
- All effect parameters adjustable via dynamic UI
- Preset save/load support
- Video export (coming soon)

## Development

### Prerequisites

- [Rust](https://rustup.rs/) with `wasm32-unknown-unknown` target
- [wasm-pack](https://rustwasm.github.io/wasm-pack/installer/)
- [Node.js](https://nodejs.org/) 18+

### Setup

1. Add the WASM target:
   ```bash
   rustup target add wasm32-unknown-unknown
   ```

2. Install wasm-pack:
   ```bash
   cargo install wasm-pack
   ```

3. Build the WASM module:
   ```bash
   cd crates/ntscrs-wasm
   wasm-pack build --target web --release --out-dir ../../web/src/lib/ntscrs/pkg
   ```

4. Install dependencies and run:
   ```bash
   cd web
   npm install
   npm run dev
   ```

## Deployment

### Vercel

1. Import this repo in [Vercel](https://vercel.com)
2. Set **Root Directory** to `web`
3. Deploy

The `vercel.json` configures the required COOP/COEP headers for SharedArrayBuffer support.

### Netlify

1. Import this repo in [Netlify](https://netlify.com)
2. Set **Base directory** to `web`
3. Deploy

Headers are configured in `netlify.toml`.

## Project Structure

```
├── crates/
│   ├── ntscrs/        # Core NTSC effect library
│   ├── ntscrs-wasm/   # WebAssembly bindings
│   └── macros/        # Proc macros for settings
└── web/               # React frontend
    ├── src/
    │   ├── components/    # UI components
    │   ├── hooks/         # React hooks
    │   ├── stores/        # Zustand state
    │   ├── workers/       # Web Workers
    │   └── lib/ntscrs/    # WASM loader
    └── public/
```

## License

MIT
