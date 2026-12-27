import "./lib/no-file-drop";
// src/renderer/main.tsx
// Point d'entrée du renderer.
//
// Volontairement SANS <React.StrictMode> : en développement, StrictMode
// invoque deux fois chaque effet, ce qui ferait tourner deux fois la mise en
// place impérative du contentEditable (innerHTML + surlignage + position du
// curseur). C'est inoffensif en théorie, mais cela rendrait tout diagnostic de
// bug d'édition inutilement confus. Le reste de l'application ne dépend
// d'aucun comportement propre à StrictMode.

import { createRoot } from 'react-dom/client';
import { App } from './App';
// Polices livrees avec le logiciel : aucune connexion a Google.
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';
import '@fontsource/merriweather/400.css';
import '@fontsource/lora/400.css';
import '@fontsource/open-sans/400.css';
import '@fontsource/montserrat/400.css';
import './styles/style.css';

const container = document.getElementById('root');
if (!container) throw new Error('Élément #root introuvable dans index.html');

// Sous Tauri (lot T5c), window.api est installe avant l affichage.
async function start(root: HTMLElement): Promise<void> {
  if ("__TAURI_INTERNALS__" in window) {
    const { installTauriApi } = await import("./tauri-api");
    installTauriApi();
    // Lot T11a : reglages recopies par la version 1.6.1.
    const { importInterfaceSettings } = await import("./tauri-settings-import");
    await importInterfaceSettings();
  }
  createRoot(root).render(<App />);
}

void start(container);
