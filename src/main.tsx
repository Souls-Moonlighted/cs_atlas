import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import 'katex/dist/katex.min.css';
import './styles/palettes.css';
import './styles/global.css';
import './styles/prose.css';
import './styles/visualizers.css';
import './styles/ui.css';
import { ThemeProvider } from './theme/ThemeContext';
import { LocaleProvider } from './i18n/LocaleContext';
import { EngagementProvider } from './lib/engagement';
import App from './App';

const rawBase = import.meta.env.BASE_URL || '/';
const normalizedBase = rawBase === '/' ? undefined : rawBase.replace(/\/+$/, '');

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <BrowserRouter basename={normalizedBase}>
        <ThemeProvider>
          <LocaleProvider>
            <EngagementProvider>
              <App />
            </EngagementProvider>
          </LocaleProvider>
        </ThemeProvider>
      </BrowserRouter>
    </StrictMode>
  );
}
