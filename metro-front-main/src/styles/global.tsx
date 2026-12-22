import { createGlobalStyle } from "styled-components";

// O antd entra pelo App.less (versao LESS), com o tema definido no craco.config.js.
const FONTE = `-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`;

const GlobalStyle = createGlobalStyle`
  * {
    padding: 0;
    margin: 0;
    outline: 0;
    box-sizing: border-box;
  }
  html, body, #root {
    height: 100%;
  }
  body {
    font-family: ${FONTE};
    color: #1D1D1F;
    background: #F5F5F7;
    text-rendering: optimizeLegibility !important;
    -webkit-font-smoothing: antialiased !important;
    -moz-osx-font-smoothing: grayscale;
    letter-spacing: -0.01em;
  }
  input, button, textarea, select {
    font-family: ${FONTE};
  }
  button {
    cursor: pointer
  }
`;

export default GlobalStyle;
