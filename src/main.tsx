import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/grenze/latin-600.css';
import { createRoot } from 'react-dom/client';
import './style.css';
import { App } from './ui/App';

createRoot(document.getElementById('root')!).render(<App />);
