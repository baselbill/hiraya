import { renderToString } from 'react-dom/server';
import { Website } from './components/website.jsx';
import { ssr } from './ssr.js';

export function renderPage(lang) {
  ssr.lang = lang;
  return renderToString(<Website />);
}
