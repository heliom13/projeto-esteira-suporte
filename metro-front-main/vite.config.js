import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Tema no estilo Apple (cores do sistema iOS/macOS, cantos arredondados,
// fonte do sistema). Aplicado no antd inteiro via variaveis LESS.
const FONTE =
  "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export default defineConfig(({ mode }) => {
  // REACT_APP_* continua valendo (Dockerfile e Render passam REACT_APP_API_URL no build).
  const env = loadEnv(mode, process.cwd(), 'REACT_APP_');
  return {
    plugins: [react()],
    define: {
      'process.env.REACT_APP_API_URL': JSON.stringify(env.REACT_APP_API_URL ?? ''),
      'process.env.REACT_APP_WHATSAPP_SUPORTE': JSON.stringify(env.REACT_APP_WHATSAPP_SUPORTE ?? ''),
    },
    resolve: {
      // "@import '~antd/...'" (estilo do webpack) continua funcionando.
      alias: [{ find: /^~/, replacement: '' }],
    },
    css: {
      preprocessorOptions: {
        less: {
          javascriptEnabled: true,
          modifyVars: {
            "@primary-color": "#007AFF",
            "@link-color": "#007AFF",
            "@success-color": "#34C759",
            "@warning-color": "#FF9500",
            "@error-color": "#FF3B30",
            "@info-color": "#007AFF",
            "@font-family": FONTE,
            "@font-size-base": "14px",
            "@heading-color": "#1D1D1F",
            "@text-color": "#1D1D1F",
            "@text-color-secondary": "#6E6E73",
            "@border-radius-base": "10px",
            "@border-radius-sm": "7px",
            "@border-color-base": "#D2D2D7",
            "@border-color-split": "rgba(60, 60, 67, 0.12)",
            "@background-color-light": "#F5F5F7",
            "@body-background": "#FFFFFF",
            "@layout-body-background": "#F5F5F7",
            "@layout-header-background": "rgba(255, 255, 255, 0.72)",
            "@layout-sider-background": "#F2F2F5",
            "@height-base": "34px",
            "@height-lg": "42px",
            "@height-sm": "28px",
            "@btn-font-weight": "500",
            "@btn-shadow": "none",
            "@btn-primary-shadow": "0 1px 2px rgba(0, 122, 255, 0.28)",
            "@btn-text-shadow": "none",
            "@input-hover-border-color": "#007AFF",
            "@outline-blur-size": "0",
            "@outline-width": "3px",
            "@outline-color": "#007AFF",
            "@outline-fade": "25%",
            "@card-radius": "14px",
            "@card-head-font-size": "16px",
            "@table-header-bg": "#FAFAFC",
            "@table-header-color": "#6E6E73",
            "@table-row-hover-bg": "#F2F7FF",
            "@table-border-radius-base": "12px",
            "@modal-header-border-width": "0",
            "@modal-footer-border-width": "0",
            "@tabs-ink-bar-color": "#007AFF",
            "@menu-item-active-bg": "rgba(0, 122, 255, 0.10)",
            "@menu-item-height": "34px",
            "@menu-inline-toplevel-item-height": "34px",
            "@menu-item-vertical-margin": "2px",
            "@menu-bg": "transparent",
            "@tag-border-radius": "999px",
            "@shadow-1-down": "0 8px 28px -6px rgba(0, 0, 0, 0.16), 0 0 0 0.5px rgba(0, 0, 0, 0.08)",
            "@shadow-2": "0 12px 40px -8px rgba(0, 0, 0, 0.22), 0 0 0 0.5px rgba(0, 0, 0, 0.08)",
          },
        },
      },
    },
    // Mesma pasta do build antigo (o Dockerfile copia /app/build para o nginx).
    build: { outDir: 'build', sourcemap: false },
    server: { port: 3000 },
  };
});
