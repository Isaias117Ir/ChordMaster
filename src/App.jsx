import React, { useState, useEffect, useRef, useLayoutEffect, useCallback } from 'react';
import { 
  ChevronLeft, Guitar, Book, Play, Pause, Plus, Trash2, X, Settings2, 
  Volume2, Clock, Music, Save, FolderOpen, Palette, Check, Layout, Grid, Activity, Settings, Radio, Mic 
} from 'lucide-react';

/**
 * --- ESTILOS GLOBALES Y UTILIDADES (FUTURISTIC UI) ---
 */
const GLOBAL_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;700;900&family=Rajdhani:wght@300;500;700&display=swap');

  :root {
    --color-cyan: #00f3ff;
    --color-magenta: #ff00ff;
    --color-yellow: #fcee0a;
    --color-green: #39ff14;
    --color-bg-dark: #050510;
    --font-head: 'Orbitron', sans-serif;
    --font-body: 'Rajdhani', sans-serif;
  }

  body { font-family: var(--font-body); background-color: var(--color-bg-dark); color: #fff; margin: 0; overflow: hidden; }
  
  /* Utility Classes */
  .font-head { font-family: var(--font-head); }
  .font-body { font-family: var(--font-body); }
  
  .text-glow-cyan { text-shadow: 0 0 10px rgba(0, 243, 255, 0.7); }
  .text-glow-magenta { text-shadow: 0 0 10px rgba(255, 0, 255, 0.7); }
  .text-glow-green { text-shadow: 0 0 10px rgba(57, 255, 20, 0.7); }
  
  .cyber-box {
    background: rgba(10, 15, 30, 0.7);
    border: 1px solid rgba(0, 243, 255, 0.2);
    backdrop-filter: blur(12px);
    box-shadow: 0 0 15px rgba(0, 0, 0, 0.5);
  }
  
  .cyber-btn {
    position: relative;
    clip-path: polygon(10% 0, 100% 0, 100% 70%, 90% 100%, 0 100%, 0 30%);
    transition: all 0.2s ease;
    text-transform: uppercase;
    letter-spacing: 2px;
    background: rgba(15, 23, 42, 0.9);
    border-left: 2px solid transparent;
  }
  .cyber-btn:active { transform: scale(0.98); }
  
  .scanline-overlay {
    background: linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.06), rgba(0, 255, 0, 0.02), rgba(0, 0, 255, 0.06));
    background-size: 100% 2px, 3px 100%;
    pointer-events: none;
    z-index: 50;
  }

  /* Custom Scrollbar */
  ::-webkit-scrollbar { width: 4px; height: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: #333; border-radius: 2px; }
  ::-webkit-scrollbar-thumb:hover { background: var(--color-cyan); }
  
  /* Animations */
  @keyframes scan { 0% { top: 0%; } 100% { top: 100%; } }
  .animate-scan { position: absolute; width: 100%; height: 2px; background: rgba(0, 243, 255, 0.5); animation: scan 3s linear infinite; pointer-events: none; }
`;

/**
 * --- MOTOR DE AUDIO ---
 */
const audioCtx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
  ? new (window.AudioContext || window.webkitAudioContext)()
  : null;

const unlockAudioContext = () => {
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().then(() => console.log("Audio System Online"));
  }
};

/**
 * --- ALMACENAMIENTO ---
 */
const PRESETS_KEY = 'chordmaster_presets_v2';
const PREFS_KEY = 'chordmaster_prefs_v2';

const savePresetToStorage = (name, progressionBars, bpm, timeSignature) => {
  try {
    const newPreset = { id: Date.now(), name, progressionBars, bpm, timeSignature, createdAt: new Date().toISOString() };
    const existing = JSON.parse(localStorage.getItem(PRESETS_KEY) || '[]');
    localStorage.setItem(PRESETS_KEY, JSON.stringify([...existing, newPreset]));
  } catch (e) { console.error(e); }
};
const getPresetsFromStorage = () => {
    try { return JSON.parse(localStorage.getItem(PRESETS_KEY) || '[]'); } catch (e) { return []; }
};
const deletePresetFromStorage = (id) => {
    try {
        const existing = getPresetsFromStorage();
        localStorage.setItem(PRESETS_KEY, JSON.stringify(existing.filter(p => p.id !== id)));
    } catch (e) { console.error(e); }
};
const savePrefsToStorage = (bgId, skinId) => {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify({ bgId, skinId })); } catch(e) {}
};
const getPrefsFromStorage = () => {
    try {
        const prefs = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
        return { bgId: prefs.bgId || 'bg-cyber-city', skinId: prefs.skinId || 'holo-cyan' };
    } catch(e) { return { bgId: 'bg-cyber-city', skinId: 'holo-cyan' }; }
};

/**
 * --- DATA: FONDOS (RESTORED + FUTURISTIC) ---
 */
const BACKGROUNDS = [
  // --- FUTURISTA / SCIFI (v2) ---
  { id: 'bg-cyber-city', name: 'Cyber City', css: 'bg-slate-900', style: { backgroundImage: 'radial-gradient(circle at 50% 100%, #1a1a2e, #000), linear-gradient(0deg, rgba(0,243,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(0,243,255,0.1) 1px, transparent 1px)', backgroundSize: '100% 100%, 40px 40px, 40px 40px', backgroundPosition: '0 0, 0 0, 0 0' } },
  { id: 'bg-neon-grid', name: 'La Rejilla', css: 'bg-black', style: { backgroundImage: 'linear-gradient(rgba(255, 0, 255, 0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 0, 255, 0.2) 1px, transparent 1px)', backgroundSize: '30px 30px', perspective: '500px' } },
  { id: 'bg-deep-space', name: 'Espacio Profundo', css: 'bg-[#050510]', style: { backgroundImage: 'radial-gradient(white, rgba(255,255,255,.2) 2px, transparent 3px), radial-gradient(white, rgba(255,255,255,.15) 1px, transparent 2px), radial-gradient(white, rgba(255,255,255,.1) 2px, transparent 3px)', backgroundSize: '550px 550px, 350px 350px, 250px 250px', backgroundPosition: '0 0, 40px 60px, 130px 270px' } },
  { id: 'bg-holodeck', name: 'Holocubierta', css: 'bg-yellow-900', style: { backgroundColor: '#111', backgroundImage: 'linear-gradient(rgba(252, 238, 10, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(252, 238, 10, 0.1) 1px, transparent 1px)', backgroundSize: '50px 50px' } },
  { id: 'bg-matrix-v2', name: 'Código Matrix', css: 'bg-black', style: { backgroundImage: 'linear-gradient(0deg, transparent 24%, rgba(0, 255, 0, .2) 25%, rgba(0, 255, 0, .2) 26%, transparent 27%, transparent 74%, rgba(0, 255, 0, .2) 75%, rgba(0, 255, 0, .2) 76%, transparent 77%, transparent)', backgroundSize: '30px 30px' } },
  { id: 'bg-reactor', name: 'Reactor', css: 'bg-red-900', style: { background: 'radial-gradient(circle at center, #500 0%, #000 100%)' } },

  // --- CLÁSICOS Y TEMÁTICOS (v1) ---
  { id: 'matrix', name: 'Matrix Original', css: 'bg-black', style: { backgroundImage: 'linear-gradient(0deg, transparent 24%, rgba(32, 255, 77, .3) 25%, rgba(32, 255, 77, .3) 26%, transparent 27%, transparent 74%, rgba(32, 255, 77, .3) 75%, rgba(32, 255, 77, .3) 76%, transparent 77%, transparent), linear-gradient(90deg, transparent 24%, rgba(32, 255, 77, .3) 25%, rgba(32, 255, 77, .3) 26%, transparent 27%, transparent 74%, rgba(32, 255, 77, .3) 75%, rgba(32, 255, 77, .3) 76%, transparent 77%, transparent)', backgroundSize: '30px 30px' } },
  { id: 'mario', name: 'Reino Champiñón', css: 'bg-[#5c94fc]', style: {} },
  { id: 'tron', name: 'Tron Clásico', css: 'bg-gray-900', style: { backgroundImage: 'linear-gradient(rgba(0, 255, 255, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 255, 255, 0.1) 1px, transparent 1px)', backgroundSize: '20px 20px' } },
  { id: 'arcade', name: 'Arcade', css: 'bg-indigo-900', style: { backgroundImage: 'radial-gradient(circle, #ff00ff 2px, transparent 2.5px)', backgroundSize: '20px 20px' } },
  { id: 'toxic', name: 'Residuos Tóxicos', css: 'bg-gray-900', style: { backgroundImage: 'repeating-linear-gradient(45deg, #111 0, #111 10px, #4ade80 10px, #4ade80 20px)' } },
  { id: 'lava', name: 'Magma', css: 'bg-red-900', style: { backgroundImage: 'radial-gradient(circle at 50% 50%, #facc15, #ef4444, #7f1d1d)' } },
  { id: 'frost', name: 'Escarcha', css: 'bg-cyan-900', style: { backgroundImage: 'linear-gradient(to bottom right, #ecfeff, #06b6d4, #164e63)' } },
  { id: 'blueprint', name: 'Planos', css: 'bg-[#00509d]', style: { backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '20px 20px', backgroundBlendMode: 'overlay', opacity: 0.8 } },
  
  // --- GRADIENTES ---
  { id: 'sunset', name: 'Puesta de Sol', css: 'bg-gradient-to-br from-orange-500 to-purple-600', style: {} },
  { id: 'ocean', name: 'Océano Profundo', css: 'bg-gradient-to-b from-blue-900 to-black', style: {} },
  { id: 'forest', name: 'Bosque Místico', css: 'bg-gradient-to-tr from-green-900 via-emerald-800 to-teal-900', style: {} },
  { id: 'candy', name: 'Algodón de Azúcar', css: 'bg-gradient-to-r from-pink-300 via-purple-300 to-indigo-400', style: {} },
  { id: 'midnight', name: 'Medianoche', css: 'bg-gradient-to-t from-gray-900 via-purple-900 to-violet-600', style: {} },
  { id: 'fire', name: 'Fuego', css: 'bg-gradient-to-t from-yellow-500 via-red-500 to-pink-500', style: {} },
  { id: 'bg-gradient-dark', name: 'Oscuro Clásico', css: 'bg-gray-900', style: {} },

  // --- COLORES SÓLIDOS ---
  { id: 's-slate', name: 'Pizarra', css: 'bg-slate-800', style: {} },
  { id: 's-zinc', name: 'Zinc', css: 'bg-zinc-800', style: {} },
  { id: 's-stone', name: 'Piedra', css: 'bg-stone-800', style: {} },
  { id: 's-red', name: 'Rojo', css: 'bg-red-700', style: {} },
  { id: 's-orange', name: 'Naranja', css: 'bg-orange-700', style: {} },
  { id: 's-amber', name: 'Ámbar', css: 'bg-amber-700', style: {} },
  { id: 's-yellow', name: 'Oro', css: 'bg-yellow-600', style: {} },
  { id: 's-lime', name: 'Lima', css: 'bg-lime-700', style: {} },
  { id: 's-green', name: 'Verde', css: 'bg-green-700', style: {} },
  { id: 's-emerald', name: 'Esmeralda', css: 'bg-emerald-700', style: {} },
  { id: 's-teal', name: 'Turquesa', css: 'bg-teal-700', style: {} },
  { id: 's-cyan', name: 'Cian', css: 'bg-cyan-700', style: {} },
  { id: 's-sky', name: 'Cielo', css: 'bg-sky-700', style: {} },
  { id: 's-blue', name: 'Azul', css: 'bg-blue-700', style: {} },
  { id: 's-indigo', name: 'Índigo', css: 'bg-indigo-700', style: {} },
  { id: 's-violet', name: 'Violeta', css: 'bg-violet-700', style: {} },
  { id: 's-purple', name: 'Púrpura', css: 'bg-purple-700', style: {} },
  { id: 's-fuchsia', name: 'Fucsia', css: 'bg-fuchsia-700', style: {} },
  { id: 's-pink', name: 'Rosa', css: 'bg-pink-700', style: {} },
  { id: 's-rose', name: 'Rosa Fuerte', css: 'bg-rose-700', style: {} },
  { id: 's-black', name: 'Negro Puro', css: 'bg-black', style: {} },
  { id: 's-white', name: 'Blanco Limpio', css: 'bg-gray-100', style: {} },
];

/**
 * --- DATA: SKINS (RESTORED + FUTURISTIC) ---
 */
const SKINS = [
  // --- FUTURISTA (v2) ---
  { id: 'holo-cyan', name: 'Holo Cian', cardBg: 'rgba(0, 20, 30, 0.8)', text: '#00f3ff', strings: '#005f66', frets: '#00f3ff', dots: '#00f3ff', dotText: '#000', barre: '#00f3ff' },
  { id: 'neon-pink', name: 'Neón Rosa', cardBg: 'rgba(30, 0, 20, 0.8)', text: '#ff00ff', strings: '#660055', frets: '#ff00ff', dots: '#ff00ff', dotText: '#000', barre: '#ff00ff' },
  { id: 'matrix-green', name: 'Matrix Digital', cardBg: 'rgba(0, 20, 0, 0.9)', text: '#00ff00', strings: '#004400', frets: '#00ff00', dots: '#00ff00', dotText: '#000', barre: '#00ff00' },
  { id: 'cyber-yellow', name: 'Cyberpunk', cardBg: 'rgba(30, 30, 0, 0.8)', text: '#fcee0a', strings: '#665500', frets: '#fcee0a', dots: '#fcee0a', dotText: '#000', barre: '#fcee0a' },
  { id: 'clean-white', name: 'Tecnología Limpia', cardBg: 'rgba(255, 255, 255, 0.9)', text: '#111', strings: '#aaa', frets: '#333', dots: '#333', dotText: '#fff', barre: '#333' },

  // --- CLÁSICOS (v1) ---
  { id: 'classic', name: 'Clásico', cardBg: '#ffffff', text: '#1f2937', strings: '#9CA3AF', frets: '#4B5563', dots: '#3B82F6', dotText: '#ffffff', barre: '#3B82F6' },
  { id: 'dark-mode', name: 'Modo Oscuro', cardBg: '#1f2937', text: '#f3f4f6', strings: '#6B7280', frets: '#9CA3AF', dots: '#60A5FA', dotText: '#000000', barre: '#60A5FA' },
  { id: 'paper', name: 'Papel', cardBg: '#fef3c7', text: '#451a03', strings: '#b45309', frets: '#78350f', dots: '#d97706', dotText: '#ffffff', barre: '#d97706' },

  // --- NEON / CYBER (v1) ---
  { id: 'hacker', name: 'Hacker', cardBg: '#000000', text: '#22c55e', strings: '#14532d', frets: '#22c55e', dots: '#22c55e', dotText: '#000000', barre: '#15803d' },
  { id: 'tron', name: 'Tron Clásico', cardBg: '#0f172a', text: '#06b6d4', strings: '#1e293b', frets: '#0891b2', dots: '#06b6d4', dotText: '#000000', barre: '#06b6d4' },
  { id: 'hot-pink', name: 'Cyber Pink', cardBg: '#2e0218', text: '#ff00ff', strings: '#701a75', frets: '#d946ef', dots: '#f0abfc', dotText: '#000000', barre: '#d946ef' },
  { id: 'laser', name: 'Láser Rojo', cardBg: '#1a0505', text: '#ef4444', strings: '#450a0a', frets: '#991b1b', dots: '#ff0000', dotText: '#ffffff', barre: '#dc2626' },

  // --- ELEMENTOS ---
  { id: 'gold', name: 'Oro Lujoso', cardBg: '#27272a', text: '#fbbf24', strings: '#713f12', frets: '#f59e0b', dots: '#fbbf24', dotText: '#000000', barre: '#d97706' },
  { id: 'lava', name: 'Lava', cardBg: '#450a0a', text: '#fca5a5', strings: '#7f1d1d', frets: '#f87171', dots: '#ef4444', dotText: '#000000', barre: '#b91c1c' },
  { id: 'frost', name: 'Escarcha', cardBg: '#ecfeff', text: '#0e7490', strings: '#a5f3fc', frets: '#06b6d4', dots: '#0891b2', dotText: '#ffffff', barre: '#0e7490' },
  { id: 'forest', name: 'Bosque', cardBg: '#052e16', text: '#86efac', strings: '#14532d', frets: '#22c55e', dots: '#4ade80', dotText: '#000000', barre: '#166534' },
  { id: 'ocean', name: 'Océano', cardBg: '#0c4a6e', text: '#7dd3fc', strings: '#075985', frets: '#38bdf8', dots: '#0ea5e9', dotText: '#000000', barre: '#0284c7' },
  { id: 'toxic', name: 'Tóxico', cardBg: '#2e1065', text: '#a3e635', strings: '#5b21b6', frets: '#84cc16', dots: '#d9f99d', dotText: '#000000', barre: '#bef264' },

  // --- DIVERTIDOS ---
  { id: 'candy', name: 'Chicle', cardBg: '#fdf2f8', text: '#db2777', strings: '#fbcfe8', frets: '#ec4899', dots: '#f472b6', dotText: '#ffffff', barre: '#db2777' },
  { id: 'mario', name: 'Fontanero', cardBg: '#3b82f6', text: '#ffffff', strings: '#1d4ed8', frets: '#fcd34d', dots: '#ef4444', dotText: '#ffffff', barre: '#22c55e' },
  { id: 'bee', name: 'Abeja', cardBg: '#fef08a', text: '#000000', strings: '#000000', frets: '#000000', dots: '#000000', dotText: '#fef08a', barre: '#4b5563' },
  { id: 'blueprint', name: 'Planos', cardBg: '#1e3a8a', text: '#ffffff', strings: '#ffffff', frets: '#ffffff', dots: '#ffffff', dotText: '#1e3a8a', barre: '#60a5fa' },

  // --- SUAVES ---
  { id: 'pastel-purp', name: 'Lila', cardBg: '#f3e8ff', text: '#6b21a8', strings: '#d8b4fe', frets: '#a855f7', dots: '#c084fc', dotText: '#ffffff', barre: '#9333ea' },
  { id: 'pastel-green', name: 'Menta', cardBg: '#dcfce7', text: '#14532d', strings: '#86efac', frets: '#22c55e', dots: '#4ade80', dotText: '#ffffff', barre: '#16a34a' },
  { id: 'grayscale', name: 'Noir', cardBg: '#171717', text: '#737373', strings: '#404040', frets: '#525252', dots: '#a3a3a3', dotText: '#000000', barre: '#737373' },
];

// Generar variaciones extra (Monos)
['indigo', 'rose', 'orange', 'teal', 'cyan'].forEach((col) => {
  SKINS.push({
    id: `mono-${col}`,
    name: `Mono ${col.charAt(0).toUpperCase() + col.slice(1)}`,
    cardBg: '#ffffff',
    text: '#000000',
    strings: '#e5e7eb',
    frets: '#d1d5db',
    dots: `var(--color-${col}-500)`,
    dotText: '#ffffff',
    barre: '#000000'
  });
});
// Extras Manuales
SKINS.push({ id: 'vampire', name: 'Vampiro', cardBg: '#000000', text: '#ef4444', strings: '#7f1d1d', frets: '#991b1b', dots: '#dc2626', dotText: '#000000', barre: '#b91c1c' });
SKINS.push({ id: 'sunflower', name: 'Girasol', cardBg: '#fffbeb', text: '#78350f', strings: '#fcd34d', frets: '#fbbf24', dots: '#f59e0b', dotText: '#fff', barre: '#d97706' });
SKINS.push({ id: 'skyline', name: 'Horizonte', cardBg: '#f0f9ff', text: '#0c4a6e', strings: '#bae6fd', frets: '#7dd3fc', dots: '#0284c7', dotText: '#fff', barre: '#0ea5e9' });
SKINS.push({ id: 'night-owl', name: 'Búho Nocturno', cardBg: '#0f172a', text: '#818cf8', strings: '#1e293b', frets: '#3730a3', dots: '#6366f1', dotText: '#fff', barre: '#4f46e5' });
SKINS.push({ id: 'concrete', name: 'Hormigón', cardBg: '#d6d3d1', text: '#44403c', strings: '#a8a29e', frets: '#78716c', dots: '#57534e', dotText: '#fff', barre: '#44403c' });


/**
 * --- AUDIO SYNTHESIS ---
 */
const playGuitarChord = (chord, durationSeconds = 2.5, when = 0) => {
  if (!chord || !audioCtx) return;
  const startTime = when === 0 ? audioCtx.currentTime : when;
  const baseFrequencies = [82.41, 110.00, 146.83, 196.00, 246.94, 329.63];

  chord.frets.forEach((fret, stringIndex) => {
    if (fret === -1) return;
    const frequency = baseFrequencies[stringIndex] * Math.pow(2, fret / 12);
    const osc = audioCtx.createOscillator();
    osc.type = 'triangle'; osc.frequency.value = frequency;
    
    // Filtro LowPass para un sonido más limpio/sintético acorde al tema
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2500;

    const gainNode = audioCtx.createGain();
    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    const strumDelay = stringIndex * 0.035;
    const noteStart = startTime + strumDelay;

    gainNode.gain.setValueAtTime(0, noteStart);
    gainNode.gain.linearRampToValueAtTime(0.2, noteStart + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.001, noteStart + durationSeconds);

    osc.start(noteStart); osc.stop(noteStart + durationSeconds + 0.5);
  });
};

/**
 * --- DATA (FULL DICTIONARY) ---
 */
const create = (name, root, type, frets, fingers, barres = null) => ({ name, root, type, frets, fingers, barres });
const SHAPES = {
  E_Maj: { frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0] }, E_Min: { frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0] }, E_7: { frets: [0, 2, 0, 1, 0, 0], fingers: [0, 2, 0, 1, 0, 0] }, E_m7: { frets: [0, 2, 0, 0, 0, 0], fingers: [0, 1, 0, 0, 0, 0] }, E_Maj7: { frets: [0, 2, 1, 1, 0, 0], fingers: [0, 3, 1, 2, 0, 0] }, E_sus4: { frets: [0, 2, 2, 2, 0, 0], fingers: [0, 1, 2, 3, 0, 0] }, E_aug: { frets: [0, 3, 2, 1, 1, 0], fingers: [0, 3, 2, 1, 1, 0] }, E_9: { frets: [0, 2, 0, 1, 0, 2], fingers: [0, 2, 0, 1, 0, 4] }, E_dim: { frets: [0, 1, 2, 0, 2, 0], fingers: [0, 1, 2, 0, 3, 0] },
  A_Maj: { frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0] }, A_Min: { frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0] }, A_7: { frets: [-1, 0, 2, 0, 2, 0], fingers: [0, 0, 2, 0, 3, 0] }, A_m7: { frets: [-1, 0, 2, 0, 1, 0], fingers: [0, 0, 2, 0, 1, 0] }, A_Maj7: { frets: [-1, 0, 2, 1, 2, 0], fingers: [0, 0, 2, 1, 3, 0] }, A_sus4: { frets: [-1, 0, 2, 2, 3, 0], fingers: [0, 0, 1, 2, 3, 0] }, A_9: { frets: [-1, 0, 2, 4, 2, 0], fingers: [0, 0, 1, 3, 2, 0] }, A_dim: { frets: [-1, 0, 1, 2, 1, 2], fingers: [0, 0, 1, 3, 2, 4] }, A_aug: { frets: [-1, 0, 3, 2, 2, 1], fingers: [0, 0, 3, 2, 2, 1] },
};
const getBarre = (rootDisplay, rootId, chordType, rootFret, shape, barreType) => { const offset = rootFret; const newFrets = shape.frets.map(f => f === -1 ? -1 : f + offset); let barres = []; if (barreType === 'E') { barres = [{ fret: offset, fromString: 0, toString: 5 }]; } else if (barreType === 'A') { barres = [{ fret: offset, fromString: 1, toString: 5 }]; } return create(`${rootDisplay} ${chordType}`, rootId, chordType, newFrets, shape.fingers, barres); };

// DICCIONARIO COMPLETO (Sin recortes)
const CHORD_DATA = {
  "C-Mayor": create("Do Mayor", "C", "Mayor", [-1, 3, 2, 0, 1, 0], [0, 3, 2, 0, 1, 0]), "C-Menor": getBarre("Do", "C", "Menor", 3, SHAPES.A_Min, 'A'), "C-7": create("Do 7", "C", "7", [-1, 3, 2, 3, 1, 0], [0, 3, 2, 4, 1, 0]), "C-Maj7": create("Do Maj7", "C", "Maj7", [-1, 3, 2, 0, 0, 0], [0, 3, 2, 0, 0, 0]), "C-m7": getBarre("Do", "C", "m7", 3, SHAPES.A_m7, 'A'), "C-sus4": create("Do sus4", "C", "sus4", [-1, 3, 3, 0, 1, 1], [0, 3, 4, 0, 1, 1]), "C-9": create("Do 9", "C", "9", [-1, 3, 2, 0, 3, 0], [0, 2, 1, 0, 4, 0]), "C-dim": create("Do Dism", "C", "dim", [-1, 3, 4, 2, 4, -1], [0, 2, 3, 1, 4, 0]), "C-aug": create("Do Aug", "C", "aug", [-1, 3, 2, 1, 1, 0], [0, 3, 2, 1, 1, 0]),
  "C#-Mayor": getBarre("Do#", "C#", "Mayor", 4, SHAPES.A_Maj, 'A'), "C#-Menor": getBarre("Do#", "C#", "Menor", 4, SHAPES.A_Min, 'A'), "C#-7": getBarre("Do#", "C#", "7", 4, SHAPES.A_7, 'A'), "C#-Maj7": getBarre("Do#", "C#", "Maj7", 4, SHAPES.A_Maj7, 'A'), "C#-m7": getBarre("Do#", "C#", "m7", 4, SHAPES.A_m7, 'A'), "C#-sus4": getBarre("Do#", "C#", "sus4", 4, SHAPES.A_sus4, 'A'), "C#-9": getBarre("Do#", "C#", "9", 4, SHAPES.A_9, 'A'), "C#-dim": getBarre("Do#", "C#", "dim", 4, SHAPES.A_dim, 'A'), "C#-aug": getBarre("Do#", "C#", "aug", 4, SHAPES.A_aug, 'A'),
  "Db-Mayor": getBarre("Reb", "Db", "Mayor", 4, SHAPES.A_Maj, 'A'), "Db-Menor": getBarre("Reb", "Db", "Menor", 4, SHAPES.A_Min, 'A'), "Db-7": getBarre("Reb", "Db", "7", 4, SHAPES.A_7, 'A'), "Db-Maj7": getBarre("Reb", "Db", "Maj7", 4, SHAPES.A_Maj7, 'A'), "Db-m7": getBarre("Reb", "Db", "m7", 4, SHAPES.A_m7, 'A'), "Db-sus4": getBarre("Reb", "Db", "sus4", 4, SHAPES.A_sus4, 'A'), "Db-9": getBarre("Reb", "Db", "9", 4, SHAPES.A_9, 'A'), "Db-dim": getBarre("Reb", "Db", "dim", 4, SHAPES.A_dim, 'A'), "Db-aug": getBarre("Reb", "Db", "aug", 4, SHAPES.A_aug, 'A'),
  "D-Mayor": create("Re Mayor", "D", "Mayor", [-1, -1, 0, 2, 3, 2], [0, 0, 0, 1, 3, 2]), "D-Menor": create("Re Menor", "D", "Menor", [-1, -1, 0, 2, 3, 1], [0, 0, 0, 2, 3, 1]), "D-7": create("Re 7", "D", "7", [-1, -1, 0, 2, 1, 2], [0, 0, 0, 2, 1, 3]), "D-Maj7": create("Re Maj7", "D", "Maj7", [-1, -1, 0, 2, 2, 2], [0, 0, 0, 1, 1, 1], [{ fret: 2, fromString: 1, toString: 3 }]), "D-m7": create("Re m7", "D", "m7", [-1, -1, 0, 2, 1, 1], [0, 0, 0, 2, 1, 1]), "D-sus4": create("Re sus4", "D", "sus4", [-1, -1, 0, 2, 3, 3], [0, 0, 0, 1, 2, 3]), "D-9": create("Re 9", "D", "9", [-1, 5, 4, 5, 5, 5], [0, 2, 1, 3, 3, 3], [{ fret: 5, fromString: 1, toString: 3 }]), "D-dim": create("Re Dism", "D", "dim", [-1, -1, 0, 1, 0, 1], [0, 0, 0, 1, 0, 2]), "D-aug": create("Re Aug", "D", "aug", [-1, -1, 0, 3, 3, 2], [0, 0, 0, 2, 3, 1]),
  "D#-Mayor": getBarre("Re#", "D#", "Mayor", 6, SHAPES.A_Maj, 'A'), "D#-Menor": getBarre("Re#", "D#", "Menor", 6, SHAPES.A_Min, 'A'), "D#-7": getBarre("Re#", "D#", "7", 6, SHAPES.A_7, 'A'), "D#-Maj7": getBarre("Re#", "D#", "Maj7", 6, SHAPES.A_Maj7, 'A'), "D#-m7": getBarre("Re#", "D#", "m7", 6, SHAPES.A_m7, 'A'), "D#-sus4": getBarre("Re#", "D#", "sus4", 6, SHAPES.A_sus4, 'A'), "D#-9": getBarre("Re#", "D#", "9", 6, SHAPES.A_9, 'A'), "D#-dim": getBarre("Re#", "D#", "dim", 6, SHAPES.A_dim, 'A'), "D#-aug": getBarre("Re#", "D#", "aug", 6, SHAPES.A_aug, 'A'),
  "Eb-Mayor": getBarre("Mib", "Eb", "Mayor", 6, SHAPES.A_Maj, 'A'), "Eb-Menor": getBarre("Mib", "Eb", "Menor", 6, SHAPES.A_Min, 'A'), "Eb-7": getBarre("Mib", "Eb", "7", 6, SHAPES.A_7, 'A'), "Eb-Maj7": getBarre("Mib", "Eb", "Maj7", 6, SHAPES.A_Maj7, 'A'), "Eb-m7": getBarre("Mib", "Eb", "m7", 6, SHAPES.A_m7, 'A'), "Eb-sus4": getBarre("Mib", "Eb", "sus4", 6, SHAPES.A_sus4, 'A'), "Eb-9": getBarre("Mib", "Eb", "9", 6, SHAPES.A_9, 'A'), "Eb-dim": getBarre("Mib", "Eb", "dim", 6, SHAPES.A_dim, 'A'), "Eb-aug": getBarre("Mib", "Eb", "aug", 6, SHAPES.A_aug, 'A'),
  "E-Mayor": create("Mi Mayor", "E", "Mayor", [0, 2, 2, 1, 0, 0], [0, 2, 3, 1, 0, 0]), "E-Menor": create("Mi Menor", "E", "Menor", [0, 2, 2, 0, 0, 0], [0, 2, 3, 0, 0, 0]), "E-7": create("Mi 7", "E", "7", [0, 2, 0, 1, 0, 0], [0, 2, 0, 1, 0, 0]), "E-Maj7": create("Mi Maj7", "E", "Maj7", [0, 2, 1, 1, 0, 0], [0, 3, 1, 2, 0, 0]), "E-m7": create("Mi m7", "E", "m7", [0, 2, 0, 0, 0, 0], [0, 1, 0, 0, 0, 0]), "E-sus4": create("Mi sus4", "E", "sus4", [0, 2, 2, 2, 0, 0], [0, 1, 2, 3, 0, 0]), "E-9": create("Mi 9", "E", "9", [0, 2, 4, 1, 0, 0], [0, 2, 4, 1, 0, 0]), "E-dim": create("Mi Dism", "E", "dim", [-1, -1, 2, 3, 2, 3], [0, 0, 1, 3, 2, 4]), "E-aug": create("Mi Aug", "E", "aug", [0, 3, 2, 1, 1, 0], [0, 3, 2, 1, 1, 0]),
  "F-Mayor": getBarre("Fa", "F", "Mayor", 1, SHAPES.E_Maj, 'E'), "F-Menor": getBarre("Fa", "F", "Menor", 1, SHAPES.E_Min, 'E'), "F-7": getBarre("Fa", "F", "7", 1, SHAPES.E_7, 'E'), "F-Maj7": create("Fa Maj7", "F", "Maj7", [-1, 3, 3, 2, 1, 0], [0, 3, 4, 2, 1, 0]), "F-m7": getBarre("Fa", "F", "m7", 1, SHAPES.E_m7, 'E'), "F-sus4": getBarre("Fa", "F", "sus4", 1, SHAPES.E_sus4, 'E'), "F-9": getBarre("Fa", "F", "9", 1, SHAPES.E_9, 'E'), "F-dim": create("Fa Dism", "F", "dim", [-1, -1, 0, 1, 0, 1], [0, 0, 0, 1, 0, 2]), "F-aug": create("Fa Aug", "F", "aug", [-1, -1, 3, 2, 2, 1], [0, 0, 3, 2, 2, 1]),
  "F#-Mayor": getBarre("Fa#", "F#", "Mayor", 2, SHAPES.E_Maj, 'E'), "F#-Menor": getBarre("Fa#", "F#", "Menor", 2, SHAPES.E_Min, 'E'), "F#-7": getBarre("Fa#", "F#", "7", 2, SHAPES.E_7, 'E'), "F#-Maj7": getBarre("Fa#", "F#", "Maj7", 2, SHAPES.E_Maj7, 'E'), "F#-m7": getBarre("Fa#", "F#", "m7", 2, SHAPES.E_m7, 'E'), "F#-sus4": getBarre("Fa#", "F#", "sus4", 2, SHAPES.E_sus4, 'E'), "F#-9": getBarre("Fa#", "F#", "9", 2, SHAPES.E_9, 'E'), "F#-dim": getBarre("Fa#", "F#", "dim", 2, SHAPES.E_dim, 'E'), "F#-aug": getBarre("Fa#", "F#", "aug", 2, SHAPES.E_aug, 'E'),
  "Gb-Mayor": getBarre("Solb", "Gb", "Mayor", 2, SHAPES.E_Maj, 'E'), "Gb-Menor": getBarre("Solb", "Gb", "Menor", 2, SHAPES.E_Min, 'E'), "Gb-7": getBarre("Solb", "Gb", "7", 2, SHAPES.E_7, 'E'), "Gb-Maj7": getBarre("Solb", "Gb", "Maj7", 2, SHAPES.E_Maj7, 'E'), "Gb-m7": getBarre("Solb", "Gb", "m7", 2, SHAPES.E_m7, 'E'), "Gb-sus4": getBarre("Solb", "Gb", "sus4", 2, SHAPES.E_sus4, 'E'), "Gb-9": getBarre("Solb", "Gb", "9", 2, SHAPES.E_9, 'E'), "Gb-dim": getBarre("Solb", "Gb", "dim", 2, SHAPES.E_dim, 'E'), "Gb-aug": getBarre("Solb", "Gb", "aug", 2, SHAPES.E_aug, 'E'),
  "G-Mayor": create("Sol Mayor", "G", "Mayor", [3, 2, 0, 0, 0, 3], [2, 1, 0, 0, 0, 3]), "G-Menor": getBarre("Sol", "G", "Menor", 3, SHAPES.E_Min, 'E'), "G-7": create("Sol 7", "G", "7", [3, 2, 0, 0, 0, 1], [3, 2, 0, 0, 0, 1]), "G-Maj7": create("Sol Maj7", "G", "Maj7", [3, 2, 0, 0, 0, 2], [3, 2, 0, 0, 0, 1]), "G-m7": getBarre("Sol", "G", "m7", 3, SHAPES.E_m7, 'E'), "G-sus4": create("Sol sus4", "G", "sus4", [3, 3, 0, 0, 1, 3], [2, 3, 0, 0, 1, 4]), "G-9": create("Sol 9", "G", "9", [3, 2, 0, 2, 0, 3], [2, 1, 0, 3, 0, 4]), "G-dim": create("Sol Dism", "G", "dim", [-1, 1, 2, 0, 2, 0], [0, 1, 2, 0, 3, 0]), "G-aug": create("Sol Aug", "G", "aug", [3, 2, 1, 0, 0, 3], [3, 2, 1, 0, 0, 4]),
  "G#-Mayor": getBarre("Sol#", "G#", "Mayor", 4, SHAPES.E_Maj, 'E'), "G#-Menor": getBarre("Sol#", "G#", "Menor", 4, SHAPES.E_Min, 'E'), "G#-7": getBarre("Sol#", "G#", "7", 4, SHAPES.E_7, 'E'), "G#-Maj7": getBarre("Sol#", "G#", "Maj7", 4, SHAPES.E_Maj7, 'E'), "G#-m7": getBarre("Sol#", "G#", "m7", 4, SHAPES.E_m7, 'E'), "G#-sus4": getBarre("Sol#", "G#", "sus4", 4, SHAPES.E_sus4, 'E'), "G#-9": getBarre("Sol#", "G#", "9", 4, SHAPES.E_9, 'E'), "G#-dim": getBarre("Sol#", "G#", "dim", 4, SHAPES.E_dim, 'E'), "G#-aug": getBarre("Sol#", "G#", "aug", 4, SHAPES.E_aug, 'E'),
  "Ab-Mayor": getBarre("Lab", "Ab", "Mayor", 4, SHAPES.E_Maj, 'E'), "Ab-Menor": getBarre("Lab", "Ab", "Menor", 4, SHAPES.E_Min, 'E'), "Ab-7": getBarre("Lab", "Ab", "7", 4, SHAPES.E_7, 'E'), "Ab-Maj7": getBarre("Lab", "Ab", "Maj7", 4, SHAPES.E_Maj7, 'E'), "Ab-m7": getBarre("Lab", "Ab", "m7", 4, SHAPES.E_m7, 'E'), "Ab-sus4": getBarre("Lab", "Ab", "sus4", 4, SHAPES.E_sus4, 'E'), "Ab-9": getBarre("Lab", "Ab", "9", 4, SHAPES.E_9, 'E'), "Ab-dim": getBarre("Lab", "Ab", "dim", 4, SHAPES.E_dim, 'E'), "Ab-aug": getBarre("Lab", "Ab", "aug", 4, SHAPES.E_aug, 'E'),
  "A-Mayor": create("La Mayor", "A", "Mayor", [-1, 0, 2, 2, 2, 0], [0, 0, 1, 2, 3, 0]), "A-Menor": create("La Menor", "A", "Menor", [-1, 0, 2, 2, 1, 0], [0, 0, 2, 3, 1, 0]), "A-7": create("La 7", "A", "7", [-1, 0, 2, 0, 2, 0], [0, 0, 2, 0, 3, 0]), "A-Maj7": create("La Maj7", "A", "Maj7", [-1, 0, 2, 1, 2, 0], [0, 0, 2, 1, 3, 0]), "A-m7": create("La m7", "A", "m7", [-1, 0, 2, 0, 1, 0], [0, 0, 2, 0, 1, 0]), "A-sus4": create("La sus4", "A", "sus4", [-1, 0, 2, 2, 3, 0], [0, 0, 1, 2, 3, 0]), "A-9": create("La 9", "A", "9", [-1, 0, 2, 2, 0, 0], [0, 0, 1, 2, 0, 0]), "A-dim": create("La Dism", "A", "dim", [-1, 0, 1, 2, 1, 2], [0, 0, 1, 3, 2, 4]), "A-aug": create("La Aug", "A", "aug", [-1, 0, 3, 2, 2, 1], [0, 0, 3, 2, 2, 1]),
  "A#-Mayor": getBarre("La#", "A#", "Mayor", 1, SHAPES.A_Maj, 'A'), "A#-Menor": getBarre("La#", "A#", "Menor", 1, SHAPES.A_Min, 'A'), "A#-7": getBarre("La#", "A#", "7", 1, SHAPES.A_7, 'A'), "A#-Maj7": getBarre("La#", "A#", "Maj7", 1, SHAPES.A_Maj7, 'A'), "A#-m7": getBarre("La#", "A#", "m7", 1, SHAPES.A_m7, 'A'), "A#-sus4": getBarre("La#", "A#", "sus4", 1, SHAPES.A_sus4, 'A'), "A#-9": getBarre("La#", "A#", "9", 1, SHAPES.A_9, 'A'), "A#-dim": getBarre("La#", "A#", "dim", 1, SHAPES.A_dim, 'A'), "A#-aug": getBarre("La#", "A#", "aug", 1, SHAPES.A_aug, 'A'),
  "Bb-Mayor": getBarre("Sib", "Bb", "Mayor", 1, SHAPES.A_Maj, 'A'), "Bb-Menor": getBarre("Sib", "Bb", "Menor", 1, SHAPES.A_Min, 'A'), "Bb-7": getBarre("Sib", "Bb", "7", 1, SHAPES.A_7, 'A'), "Bb-Maj7": getBarre("Sib", "Bb", "Maj7", 1, SHAPES.A_Maj7, 'A'), "Bb-m7": getBarre("Sib", "Bb", "m7", 1, SHAPES.A_m7, 'A'), "Bb-sus4": getBarre("Sib", "Bb", "sus4", 1, SHAPES.A_sus4, 'A'), "Bb-9": getBarre("Sib", "Bb", "9", 1, SHAPES.A_9, 'A'), "Bb-dim": getBarre("Sib", "Bb", "dim", 1, SHAPES.A_dim, 'A'), "Bb-aug": getBarre("Sib", "Bb", "aug", 1, SHAPES.A_aug, 'A'),
  "B-Mayor": create("Si Mayor", "B", "Mayor", [-1, 2, 4, 4, 4, 2], [0, 1, 2, 3, 4, 1], [{ fret: 2, fromString: 1, toString: 5 }]), "B-Menor": create("Si Menor", "B", "Menor", [-1, 2, 4, 4, 3, 2], [0, 1, 3, 4, 2, 1], [{ fret: 2, fromString: 1, toString: 5 }]), "B-7": create("Si 7", "B", "7", [-1, 2, 1, 2, 0, 2], [0, 2, 1, 3, 0, 4]), "B-Maj7": getBarre("Si", "B", "Maj7", 2, SHAPES.A_Maj7, 'A'), "B-m7": create("Si m7", "B", "m7", [-1, 2, 0, 2, 0, 2], [0, 2, 0, 3, 0, 4]), "B-sus4": getBarre("Si", "B", "sus4", 2, SHAPES.A_sus4, 'A'), "B-9": getBarre("Si", "B", "9", 2, SHAPES.A_9, 'A'), "B-dim": create("Si Dism", "B", "dim", [-1, 2, 3, 1, 3, 1], [0, 2, 3, 1, 4, 1]), "B-aug": getBarre("Si", "B", "aug", 2, SHAPES.E_aug, 'E'),
};

const DIATONIC_MAP = {
  "C": ["C-Mayor", "D-Menor", "E-Menor", "F-Mayor", "G-Mayor", "A-Menor", "B-dim"],
  "C#": ["C#-Mayor", "D#-Menor", "F-Menor", "F#-Mayor", "G#-Mayor", "A#-Menor", "C-dim"],
  "D": ["D-Mayor", "E-Menor", "F#-Menor", "G-Mayor", "A-Mayor", "B-Menor", "C#-dim"],
  "Eb": ["Eb-Mayor", "F-Menor", "G-Menor", "Ab-Mayor", "Bb-Mayor", "C-Menor", "D-dim"],
  "E": ["E-Mayor", "F#-Menor", "G#-Menor", "A-Mayor", "B-Mayor", "C#-Menor", "D#-dim"],
  "F": ["F-Mayor", "G-Menor", "A-Menor", "Bb-Mayor", "C-Mayor", "D-Menor", "E-dim"],
  "F#": ["F#-Mayor", "G#-Menor", "A#-Menor", "B-Mayor", "C#-Mayor", "D#-Menor", "F-dim"],
  "G": ["G-Mayor", "A-Menor", "B-Menor", "C-Mayor", "D-Mayor", "E-Menor", "F#-dim"],
  "G#": ["G#-Mayor", "A#-Menor", "C-Menor", "C#-Mayor", "D#-Mayor", "F-Menor", "G-dim"],
  "Ab": ["Ab-Mayor", "Bb-Menor", "C-Menor", "Db-Mayor", "Eb-Mayor", "F-Menor", "G-dim"],
  "A": ["A-Mayor", "B-Menor", "C#-Menor", "D-Mayor", "E-Mayor", "F#-Menor", "G#-dim"],
  "Bb": ["Bb-Mayor", "C-Menor", "D-Menor", "Eb-Mayor", "F-Mayor", "G-Menor", "A-dim"],
  "B": ["B-Mayor", "C#-Menor", "D#-Menor", "E-Mayor", "F#-Mayor", "G#-Menor", "A#-dim"],
};
const DEGREES = ["I", "ii", "iii", "IV", "V", "vi", "vii°"];
const VARIANTS = ["Mayor", "Menor", "7", "Maj7", "m7", "sus4", "9", "dim", "aug"];

const RHYTHM_VALUES = { "Redonda (1)": 4, "Blanca con punto (1/2.)": 3, "Blanca (1/2)": 2, "Negra con punto (1/4.)": 1.5, "Negra (1/4)": 1, "Corchea (1/8)": 0.5 };
const TIME_SIGNATURES = { "4/4": { beatsPerBar: 4 }, "3/4": { beatsPerBar: 3 }, "2/4": { beatsPerBar: 2 }, "6/8": { beatsPerBar: 6 } };

/**
 * --- COMPONENTES UI: REDISEÑO FUTURISTA ---
 */

const GuitarChord = React.memo(({ chord, skin = SKINS[0] }) => {
  if (!chord) return null;
  const numStrings = 6, numFrets = 5, viewBoxWidth = 220, viewBoxHeight = 260;
  const margin = { top: 40, right: 30, bottom: 20, left: 45 };
  const width = viewBoxWidth - margin.left - margin.right;
  const height = viewBoxHeight - margin.top - margin.bottom;
  const stringSpacing = width / (numStrings - 1);
  const fretSpacing = height / numFrets;
  const activeFrets = chord.frets.filter(f => f > 0);
  const minActiveFret = activeFrets.length > 0 ? Math.min(...activeFrets) : 0;
  const maxActiveFret = activeFrets.length > 0 ? Math.max(...activeFrets) : 0;
  let baseFret = 1; if (maxActiveFret > 5) baseFret = minActiveFret;

  // Fallback si la skin no trae colores (ej: custom props)
  const s = {
    cardBg: skin.cardBg || 'rgba(0,0,0,0.8)',
    text: skin.text || '#0ff',
    strings: skin.strings || '#0ff',
    frets: skin.frets || '#0ff',
    dots: skin.dots || '#0ff',
    dotText: skin.dotText || '#000',
    barre: skin.barre || '#0ff',
  };

  const renderStrings = () => Array.from({ length: numStrings }).map((_, i) => { const x = margin.left + (i * stringSpacing); return <line key={`s-${i}`} x1={x} y1={margin.top} x2={x} y2={margin.top + height} stroke={s.strings} strokeWidth={i < 3 ? 2 : 1} strokeOpacity={0.6} />; });
  const renderFrets = () => Array.from({ length: numFrets + 1 }).map((_, i) => { const y = margin.top + (i * fretSpacing); const isNut = i === 0 && baseFret === 1; return <line key={`f-${i}`} x1={margin.left} y1={y} x2={margin.left + width} y2={y} stroke={s.frets} strokeWidth={isNut ? 4 : 1} strokeOpacity={isNut ? 1 : 0.5} />; });
  const renderFretIndicator = () => { if (baseFret > 1) return <text x={margin.left - 8} y={margin.top + (fretSpacing / 2) + 5} textAnchor="end" fill={s.text} fontSize="14" fontFamily="Orbitron" fontWeight="bold">{baseFret}fr</text>; return null; };
  const renderBarres = () => { if (!chord.barres) return null; return chord.barres.map((barre, i) => { const relativeFret = barre.fret - baseFret + 1; if (relativeFret < 1 || relativeFret > numFrets) return null; const fretY = margin.top + (relativeFret * fretSpacing) - (fretSpacing / 2); const startX = margin.left + (barre.fromString * stringSpacing); const endX = margin.left + (barre.toString * stringSpacing); return <rect key={`b-${i}`} x={startX} y={fretY - (stringSpacing * 0.25)} width={endX - startX} height={stringSpacing * 0.5} rx={6} fill={s.barre} opacity="0.8" filter="drop-shadow(0 0 5px currentColor)" />; }); };
  const renderDots = () => chord.frets.map((fret, index) => { const x = margin.left + (index * stringSpacing); if (fret === -1) return <text key={`m-${index}`} x={x} y={margin.top - 10} textAnchor="middle" fill="#ff0055" fontSize="16" fontFamily="monospace" fontWeight="bold">✕</text>; if (fret === 0) return <circle key={`o-${index}`} cx={x} cy={margin.top - 15} r="4" stroke={s.dots} strokeWidth="2" fill="none" />; const relativeFret = fret - baseFret + 1; if (relativeFret < 1 || relativeFret > numFrets) return null; const finger = chord.fingers ? chord.fingers[index] : null; const y = margin.top + (relativeFret * fretSpacing) - (fretSpacing / 2); if (finger > 0) { return (<g key={`fi-${index}`}> <circle cx={x} cy={y} r={stringSpacing * 0.35} fill={s.dots} stroke="none" style={{ filter: `drop-shadow(0 0 8px ${s.dots})` }} /> <text x={x} y={y + 4} textAnchor="middle" fill={s.dotText} fontSize="12" fontWeight="bold" fontFamily="Rajdhani">{finger}</text> </g>); } return null; });

  return (
    <div className="rounded-xl p-4 w-64 mx-auto animate-in fade-in zoom-in duration-300 backdrop-blur-md border border-white/10" style={{ backgroundColor: s.cardBg, boxShadow: `0 0 20px -5px ${s.text}` }}>
      <h3 className="text-2xl font-bold text-center mb-1 font-head uppercase tracking-widest" style={{ color: s.text, textShadow: `0 0 10px ${s.text}` }}>{chord.name}</h3>
      <p className="text-center text-xs mb-4 font-mono opacity-70 tracking-widest" style={{ color: s.text }}>{chord.root} // {chord.type.toUpperCase()}</p>
      <svg viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`} className="w-full h-auto">{renderStrings()}{renderFrets()}{renderFretIndicator()}{renderBarres()}{renderDots()}</svg>
    </div>
  );
});

const HomeScreen = ({ onNavigate }) => {
  const handleNav = (dest) => { unlockAudioContext(); onNavigate(dest); };
  
  const MenuButton = ({ icon: Icon, title, sub, color, onClick }) => (
    <button onClick={onClick} className="cyber-btn w-full bg-slate-900/80 hover:bg-slate-800 p-6 flex items-center justify-between group border-l-4 border-transparent hover:border-[color:var(--color-current)] transition-all" style={{ '--color-current': color }}>
      <div className="flex items-center gap-6">
        <div className="p-4 rounded-lg bg-black/50 border border-white/10 group-hover:scale-110 transition-transform shadow-[0_0_15px_rgba(0,0,0,0.5)] group-hover:shadow-[0_0_20px_var(--color-current)]">
          <Icon size={32} style={{ color: color }} />
        </div>
        <div className="text-left">
          <span className="block text-2xl font-head text-white group-hover:text-[color:var(--color-current)] transition-colors">{title}</span>
          <span className="text-xs font-body text-gray-400 uppercase tracking-[0.2em]">{sub}</span>
        </div>
      </div>
      <ChevronLeft className="rotate-180 text-gray-600 group-hover:text-white transition-colors" />
    </button>
  );

  return (
    <div className="flex flex-col items-center justify-center h-full gap-8 animate-in slide-in-from-bottom-8 duration-700 py-8">
      <div className="text-center space-y-2 relative">
        <div className="absolute inset-0 bg-cyan-500/20 blur-[50px] rounded-full pointer-events-none"></div>
        <div className="relative z-10 w-24 h-24 mx-auto bg-black/80 rounded-2xl border border-cyan-500/50 flex items-center justify-center shadow-[0_0_30px_rgba(0,243,255,0.3)] mb-6">
          <Guitar size={48} className="text-cyan-400 drop-shadow-[0_0_10px_rgba(0,243,255,0.8)]" />
        </div>
        <h1 className="text-5xl font-black text-white tracking-tighter font-head italic"><span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-600">CHORD</span>MASTER</h1>
        <p className="text-cyan-500/60 text-sm font-mono tracking-[0.5em] uppercase">VERSION v2.1</p>
      </div>
      
      <div className="w-full max-w-sm space-y-4 px-4 z-10">
        <MenuButton icon={Book} title="BIBLIOTECA" sub="Acceso a Base de Datos" color="#00f3ff" onClick={() => handleNav('library')} />
        <MenuButton icon={Grid} title="CIRCULOS" sub="Construcción de Bucles" color="#d946ef" onClick={() => handleNav('circles')} />
        <MenuButton icon={FolderOpen} title="CANCIONES" sub="Memoria Guardada" color="#22c55e" onClick={() => handleNav('presets')} />
        <MenuButton icon={Activity} title="AFINADOR" sub="Análisis de Frecuencia" color="#fcee0a" onClick={() => handleNav('tuner')} />
        <div className="pt-4 flex gap-4">
            <button onClick={() => handleNav('customization')} className="flex-1 cyber-box p-3 rounded flex flex-col items-center justify-center hover:bg-white/5 transition-colors gap-2 group">
                <Palette size={20} className="text-gray-400 group-hover:text-white" />
                <span className="text-[10px] font-head text-gray-500 group-hover:text-white uppercase">Personalizar</span>
            </button>
        </div>
      </div>
    </div>
  );
};

// --- TUNER SCREEN (FULL LOGIC + NEW UI) ---
const TunerScreen = ({ onBack }) => {
    // --- ESTILOS NEON PERSONALIZADOS ---
    const neonStyles = `
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&family=Share+Tech+Mono&display=swap');
        .font-display { font-family: 'Orbitron', sans-serif; }
        .font-mono-tech { font-family: 'Share Tech Mono', monospace; }
        .glow-text-blue { text-shadow: 0 0 10px #00f3ff; }
        .glow-text-pink { text-shadow: 0 0 10px #ff00ff; }
        .glow-text-green { text-shadow: 0 0 10px #39ff14; }
        .glow-box-blue { box-shadow: 0 0 15px #00f3ff, inset 0 0 10px rgba(0, 243, 255, 0.2); }
        .glow-box-pink { box-shadow: 0 0 15px #ff00ff, inset 0 0 10px rgba(255, 0, 255, 0.2); }
       
        .hex-bg {
            background-image: radial-gradient(circle at center, transparent 0%, #050510 100%),
                              linear-gradient(30deg, #111 12%, transparent 12.5%, transparent 87%, #111 87.5%, #111),
                              linear-gradient(150deg, #111 12%, transparent 12.5%, transparent 87%, #111 87.5%, #111),
                              linear-gradient(30deg, #111 12%, transparent 12.5%, transparent 87%, #111 87.5%, #111),
                              linear-gradient(150deg, #111 12%, transparent 12.5%, transparent 87%, #111 87.5%, #111),
                              linear-gradient(60deg, #222 25%, transparent 25.5%, transparent 75%, #222 75%, #222),
                              linear-gradient(60deg, #222 25%, transparent 25.5%, transparent 75%, #222 75%, #222);
            background-size: 40px 70px;
            background-position: 0 0, 0 0, 0 0, 20px 35px, 20px 35px, 0 0, 20px 35px;
            opacity: 0.3;
        }


        .scanline {
            width: 100%; height: 2px; background: rgba(0, 243, 255, 0.3);
            position: absolute; animation: scan 3s linear infinite;
            z-index: 10; pointer-events: none;
        }
        @keyframes scan { 0% { top: 0%; } 100% { top: 100%; } }
    `;


    // --- LÓGICA DE AUDIO ---
    const noteStrings = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
    const GUITAR_TUNINGS = {
        'E Standard': { notes: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'], freqs: [82.41, 110.00, 146.83, 196.00, 246.94, 329.63] },
        'Drop D': { notes: ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'], freqs: [73.42, 110.00, 146.83, 196.00, 246.94, 329.63] },
        'Eb Standard': { notes: ['Eb2', 'Ab2', 'Db3', 'Gb3', 'Bb3', 'Eb4'], freqs: [77.78, 103.83, 138.59, 185.00, 233.08, 311.13] },
        'Open G': { notes: ['D2', 'G2', 'D3', 'G3', 'B3', 'D4'], freqs: [73.42, 98.00, 146.83, 196.00, 246.94, 293.66] }
    };
    const VIOLIN_TUNING = { notes: ['G3', 'D4', 'A4', 'E5'], freqs: [196.00, 293.66, 440.00, 659.25] };


    function autoCorrelate(buf, sampleRate) {
        let SIZE = buf.length;
        let rms = 0;
        for (let i = 0; i < SIZE; i++) { let val = buf[i]; rms += val * val; }
        rms = Math.sqrt(rms / SIZE);
       
        // Ajustado: Umbral más bajo para captar notas con sustain suave
        if (rms < 0.008) return -1;


        // Recorte inteligente: Usar más buffer para notas graves
        let r1 = 0, r2 = SIZE - 1, thres = 0.2;
        for (let i = 0; i < SIZE / 2; i++) { if (Math.abs(buf[i]) < thres) { r1 = i; break; } }
        for (let i = 1; i < SIZE / 2; i++) { if (Math.abs(buf[SIZE - i]) < thres) { r2 = SIZE - i; break; } }
        buf = buf.slice(r1, r2); SIZE = buf.length;


        let c = new Array(SIZE).fill(0);
        for (let i = 0; i < SIZE; i++) { for (let j = 0; j < SIZE - i; j++) { c[i] = c[i] + buf[j] * buf[j + i]; } }
       
        let d = 0; while (c[d] > c[d + 1]) d++;
        let maxval = -1, maxpos = -1;
        for (let i = d; i < SIZE; i++) { if (c[i] > maxval) { maxval = c[i]; maxpos = i; } }
        let T0 = maxpos;
        let x1 = c[T0 - 1], x2 = c[T0], x3 = c[T0 + 1];
        let a = (x1 + x3 - 2 * x2) / 2;
        let b = (x3 - x1) / 2;
        if (a) T0 = T0 - b / (2 * a);
        return sampleRate / T0;
    }


    function getNoteFromFreq(frequency) { return Math.round(12 * (Math.log(frequency / 440) / Math.log(2))) + 69; }
    function getCents(frequency, targetFreq) { return 1200 * Math.log2(frequency / targetFreq); }


    // --- ESTADO DEL COMPONENTE ---
    const [subScreen, setSubScreen] = useState('menu'); // 'menu', 'guitar', 'violin'
    const [tuning, setTuning] = useState('E Standard');
    const [pitch, setPitch] = useState(null);
    const [noteName, setNoteName] = useState('--');
    const [cents, setCents] = useState(0);
    const [targetString, setTargetString] = useState(null);
    const [manualStringIndex, setManualStringIndex] = useState(null);
    const [showSettings, setShowSettings] = useState(false);
   
    const audioContextRef = useRef(null);
    const analyserRef = useRef(null);
    const filterRef = useRef(null); // Ref para el filtro
    const rafId = useRef(null);


    // --- EFECTO DE AUDIO MEJORADO ---
    useEffect(() => {
        if (subScreen === 'menu') return;


        const startAudio = async () => {
            try {
                if (!audioContextRef.current) {
                    audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
                }
                if (audioContextRef.current.state === 'suspended') {
                    await audioContextRef.current.resume();
                }
               
                analyserRef.current = audioContextRef.current.createAnalyser();
                // AUMENTADO: 4096 para mejor resolución en bajos (E2 = ~82Hz necesita buffers largos)
                analyserRef.current.fftSize = 4096;
                analyserRef.current.smoothingTimeConstant = 0.8; // Suavizar input


                // NUEVO: LowPass Filter para eliminar armónicos agudos que confunden al algoritmo
                filterRef.current = audioContextRef.current.createBiquadFilter();
                filterRef.current.type = "lowpass";
                filterRef.current.frequency.value = 1000; // Corte en 1000Hz (suficiente para fundamentales de guitarra)
                filterRef.current.Q.value = 0.5;


                const stream = await navigator.mediaDevices.getUserMedia({ audio: {
                    echoCancellation: false,
                    autoGainControl: false, // Importante para sustain natural
                    noiseSuppression: false
                }});
                const microphone = audioContextRef.current.createMediaStreamSource(stream);
               
                // Conexión: Mic -> Filtro -> Analizador
                microphone.connect(filterRef.current);
                filterRef.current.connect(analyserRef.current);


                // Default manual index for Violin
                if (subScreen === 'violin' && manualStringIndex === null) setManualStringIndex(2);


                updatePitch();
            } catch (err) {
                console.error("Mic Error", err);
                alert("Permite el acceso al micrófono.");
            }
        };


        startAudio();


        return () => {
            if (rafId.current) cancelAnimationFrame(rafId.current);
            if (audioContextRef.current) audioContextRef.current.close();
            audioContextRef.current = null;
        };
    }, [subScreen, tuning]);


    const updatePitch = () => {
        if (!analyserRef.current) return;
        const buf = new Float32Array(analyserRef.current.fftSize);
        analyserRef.current.getFloatTimeDomainData(buf);
        const freq = autoCorrelate(buf, audioContextRef.current.sampleRate);


        if (freq !== -1) {
            const currentTuningData = subScreen === 'guitar' ? GUITAR_TUNINGS[tuning] : VIOLIN_TUNING;
            const targetFreqs = currentTuningData.freqs;
            const targetNotes = currentTuningData.notes;


            let closestStringIndex = -1;
            let minDiff = Infinity;


            if (subScreen === 'violin' && manualStringIndex !== null) {
                closestStringIndex = manualStringIndex;
                minDiff = Math.abs(freq - targetFreqs[manualStringIndex]);
            } else {
                targetFreqs.forEach((tf, index) => {
                    const diff = Math.abs(freq - tf);
                    if (diff < minDiff) { minDiff = diff; closestStringIndex = index; }
                });
            }


            const targetF = targetFreqs[closestStringIndex];
            const calculatedCents = getCents(freq, targetF);


            // Filtrado simple de errores de octava (si detecta muy agudo repentinamente)
            if (freq > 800 && subScreen === 'guitar') return; // Ignorar ruido agudo


            setPitch(freq.toFixed(1));
            setNoteName(targetNotes[closestStringIndex]);
            setCents(calculatedCents);
            setTargetString(closestStringIndex);
        } else {
            // No resetear inmediatamente para evitar parpadeo
            // setPitch(null);
        }
        rafId.current = requestAnimationFrame(updatePitch);
    };


    // --- RENDERIZADO ---
   
    // 1. SUB-MENU DE SELECCIÓN
    if (subScreen === 'menu') {
        return (
            <div className="h-full w-full flex flex-col items-center justify-center p-6 relative bg-[#050510] overflow-hidden animate-in fade-in zoom-in duration-300">
                <style>{neonStyles}</style>
                <div className="absolute inset-0 hex-bg z-0"></div>
                <div className="scanline"></div>
               
                {/* Header Integrado */}
                <div className="absolute top-0 left-0 right-0 p-4 z-20 flex items-center">
                    <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white">
                        <ChevronLeft />
                    </button>
                    <h2 className="text-xl font-bold text-white ml-2">Afinador Pro</h2>
                </div>


                <h2 className="z-10 text-xl text-cyan-500/80 mb-8 font-mono-tech tracking-widest text-center mt-10">SELECCIONAR MÓDULO</h2>


                <div className="z-10 flex flex-col gap-6 w-full max-w-sm">
                    {/* Guitar Module */}
                    <button onClick={() => setSubScreen('guitar')} className="border border-cyan-500/50 bg-gray-900/80 p-6 rounded-xl hover:border-cyan-400 hover:bg-cyan-900/30 transition-all group relative overflow-hidden flex items-center gap-6">
                        <div className="absolute inset-0 bg-cyan-500/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                        <div className="bg-gray-900 p-4 rounded-full border border-cyan-500/30 group-hover:scale-110 transition-transform"><Guitar size={32} className="text-cyan-400" /></div>
                        <div className="text-left">
                            <h3 className="text-2xl font-display font-bold text-white group-hover:text-cyan-300 glow-text-blue">GUITARRA</h3>
                            <p className="text-[10px] text-cyan-500/70 tracking-widest font-mono-tech">PRECISIÓN DE BAJOS</p>
                        </div>
                    </button>


                    {/* Violin Module */}
                    <button onClick={() => setSubScreen('violin')} className="border border-pink-500/50 bg-gray-900/80 p-6 rounded-xl hover:border-pink-400 hover:bg-pink-900/30 transition-all group relative overflow-hidden flex items-center gap-6">
                        <div className="absolute inset-0 bg-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                        <div className="bg-gray-900 p-4 rounded-full border border-pink-500/30 group-hover:scale-110 transition-transform"><Music size={32} className="text-pink-400" /></div>
                        <div className="text-left">
                            <h3 className="text-2xl font-display font-bold text-white group-hover:text-pink-300 glow-text-pink">VIOLÍN</h3>
                            <p className="text-[10px] text-pink-500/70 tracking-widest font-mono-tech">ASISTENCIA DE CUERDA</p>
                        </div>
                    </button>
                </div>
            </div>
        );
    }


    // 2. INTERFAZ DE AFINACIÓN (GUITARRA O VIOLÍN)
    const isInTune = pitch && Math.abs(cents) < 5;
    const isFlat = pitch && cents < -5;
    const isSharp = pitch && cents > 5;
    const currentTuningData = subScreen === 'guitar' ? GUITAR_TUNINGS[tuning] : VIOLIN_TUNING;
    const targetNotes = currentTuningData.notes;
    const statusColor = !pitch ? 'text-gray-600 border-gray-600' : Math.abs(cents) < 5 ? 'text-green-400 border-green-400' : cents < 0 ? 'text-orange-400 border-orange-400' : (subScreen === 'guitar' ? 'text-pink-500 border-pink-500' : 'text-purple-500 border-purple-500');


    // -- VISTA VIOLIN --
    if (subScreen === 'violin') {
        return (
            <div className="h-full w-full flex flex-col bg-[#050510] relative overflow-hidden animate-in fade-in duration-500">
                <style>{neonStyles}</style>
                <div className="absolute inset-0 hex-bg opacity-20"></div>
                {/* Header Violin */}
                <div className="z-10 flex justify-between items-center p-4 bg-black/50 backdrop-blur-sm border-b border-gray-800">
                    <button onClick={() => setSubScreen('menu')} className="text-gray-400 hover:text-white flex items-center gap-2 font-mono-tech text-sm"><ChevronLeft size={16}/> SALIR</button>
                    <div className="font-display text-pink-500 text-lg tracking-widest glow-text-pink">VIOLÍN</div>
                    <div className={`p-2 rounded-full ${pitch ? 'bg-green-500/20 text-green-400 animate-pulse' : 'bg-red-500/20 text-red-400'}`}><Mic size={16} /></div>
                </div>


                <div className="flex-1 flex flex-col items-center justify-center relative z-10 pb-10">
                    <div className={`relative w-64 h-64 rounded-full border-4 flex items-center justify-center transition-all duration-300 ${statusColor} ${isInTune ? 'glow-box-blue bg-green-900/20 scale-105' : 'bg-transparent'}`}>
                        <div className={`absolute inset-2 rounded-full border border-dashed border-opacity-50 transition-all duration-1000 ${isFlat ? 'border-orange-500 -rotate-90' : isSharp ? 'border-purple-500 rotate-90' : 'border-green-500 rotate-0'}`}></div>
                        <div className="flex flex-col items-center z-20">
                            <span className={`text-6xl font-display font-bold ${isInTune ? 'text-white glow-text-green' : 'text-gray-300'}`}>{targetNotes[manualStringIndex]}</span>
                            {pitch ? (
                                <div className="flex flex-col items-center mt-2">
                                    <span className="text-lg font-mono-tech text-cyan-400">{pitch} Hz</span>
                                    <span className={`text-xs mt-1 tracking-widest font-mono-tech ${isFlat ? 'text-orange-400' : isSharp ? 'text-purple-400' : 'text-green-400'}`}>{isInTune ? 'PERFECTO' : isFlat ? 'BAJO' : 'ALTO'}</span>
                                </div>
                            ) : (<span className="text-xs text-gray-600 animate-pulse mt-4 font-mono-tech">ESCUCHANDO...</span>)}
                        </div>
                    </div>
                    {/* Visualizer Bar Violin */}
                    {pitch && (
                        <div className="mt-8 w-64 h-2 bg-gray-800 rounded-full relative overflow-hidden">
                            <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-white z-10"></div>
                            <div className={`absolute top-0 bottom-0 w-4 rounded-full transition-all duration-100 ${isInTune ? 'bg-green-400' : isFlat ? 'bg-orange-500' : 'bg-purple-500'}`} style={{ left: `${Math.min(Math.max(50 + (cents * 1.5), 0), 100)}%`, transform: 'translateX(-50%)', boxShadow: isInTune ? '0 0 10px #39ff14' : 'none' }}></div>
                        </div>
                    )}
                </div>


                {/* String Selectors Violin */}
                <div className="z-10 pb-6 pt-2 px-6 flex justify-center gap-4 bg-black/40 backdrop-blur-sm">
                    {targetNotes.map((note, idx) => (
                        <button key={note} onClick={() => setManualStringIndex(idx)} className={`w-12 h-12 rounded-full flex flex-col items-center justify-center border transition-all duration-300 font-display text-lg ${manualStringIndex === idx ? 'border-pink-500 bg-pink-500/20 text-white glow-box-pink scale-110' : 'border-gray-700 text-gray-500 hover:border-pink-500/50'}`}>
                            {note.charAt(0)}
                            <span className="text-[8px] font-mono-tech opacity-60">Str {4-idx}</span>
                        </button>
                    ))}
                </div>
            </div>
        );
    }


    // -- VISTA GUITARRA --
    return (
        <div className="h-full w-full flex flex-col bg-[#050510] relative overflow-hidden animate-in fade-in duration-500">
            <style>{neonStyles}</style>
            <div className="absolute inset-0 hex-bg opacity-30"></div>
            {/* Header Guitar */}
            <div className="z-20 flex justify-between items-center p-4 bg-gray-900/80 border-b border-cyan-900/30 backdrop-blur-md">
                <button onClick={() => setSubScreen('menu')} className="text-cyan-600 hover:text-cyan-400 flex items-center gap-1 font-mono-tech text-sm"><ChevronLeft size={16}/> ATRÁS</button>
                <div className="flex flex-col items-center">
                    <span className="text-[8px] text-cyan-600 tracking-[0.2em] font-mono-tech">MODO ACTUAL</span>
                    <button onClick={() => setShowSettings(!showSettings)} className="font-display text-cyan-400 glow-text-blue flex items-center gap-2 hover:text-white transition-colors text-sm">
                        {tuning.toUpperCase()} <Settings size={12} />
                    </button>
                </div>
                <Volume2 size={16} className={`${pitch ? 'text-green-400' : 'text-gray-700'}`} />
            </div>


            {/* Tuning Settings Overlay */}
            {showSettings && (
                <div className="absolute inset-0 z-50 bg-black/95 backdrop-blur-lg flex flex-col items-center justify-center p-6 transition-all animate-in fade-in">
                    <h3 className="text-lg font-display text-white mb-6 border-b border-cyan-500 pb-2 px-4">SELECCIONAR AFINACIÓN</h3>
                    <div className="flex flex-col gap-3 w-full max-w-xs">
                        {Object.keys(GUITAR_TUNINGS).map(t => (
                            <button key={t} onClick={() => { setTuning(t); setShowSettings(false); }} className={`p-3 border rounded hover:bg-cyan-900/30 transition-all text-left flex justify-between items-center font-mono-tech text-xs ${tuning === t ? 'border-cyan-400 text-cyan-400 bg-cyan-900/20' : 'border-gray-800 text-gray-400'}`}>
                                <span>{t}</span> {tuning === t && <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full glow-box-blue"></div>}
                            </button>
                        ))}
                    </div>
                    <button onClick={() => setShowSettings(false)} className="mt-8 text-gray-500 hover:text-white text-xs font-mono-tech">CANCELAR</button>
                </div>
            )}


            {/* Guitar Visuals */}
            <div className="flex-1 flex flex-col relative z-10">
                <div className="flex-1 flex items-center justify-center relative">
                    {/* Strings Background */}
                    <div className="absolute w-full h-full flex flex-col justify-between py-12 px-10 opacity-20 pointer-events-none">
                        {[1,2,3,4,5,6].map(i => <div key={i} className="w-full h-px bg-cyan-400"></div>)}
                    </div>
                    {/* Note Indicators */}
                    <div className="flex flex-col gap-5 z-10 w-full max-w-xs px-4">
                        {targetNotes.map((n, idx) => {
                            const isTarget = targetString === idx && pitch !== null;
                            const isActiveInTune = isTarget && isInTune;
                            return (
                                <div key={idx} className="flex items-center justify-between">
                                    <span className="text-[10px] text-gray-600 font-mono-tech w-6 text-right mr-2">{idx + 1}</span>
                                    <div className={`flex-1 h-px transition-all duration-300 ${isTarget ? (isActiveInTune ? 'bg-green-400 shadow-[0_0_10px_#39ff14]' : 'bg-cyan-400 shadow-[0_0_8px_#00f3ff]') : 'bg-gray-800'}`}></div>
                                    <div className={`w-8 h-8 rounded flex items-center justify-center border transition-all duration-200 font-bold font-display ml-2 text-sm ${isTarget ? (isActiveInTune ? 'border-green-400 bg-green-900/40 text-green-400 scale-125' : 'border-cyan-400 bg-cyan-900/40 text-cyan-400 scale-125') : 'border-gray-800 bg-gray-900 text-gray-600'}`}>
                                        {n.replace(/[0-9]/g, '')}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>


                {/* Tuner HUD */}
                <div className="h-40 bg-gray-900 border-t border-cyan-900/50 relative flex flex-col items-center justify-center">
                    <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-cyan-500/30 z-0"></div>
                    {pitch ? (
                        <>
                            <div className="text-5xl font-display font-bold mb-1 relative z-10">
                                <span className={isInTune ? 'text-white glow-text-green' : isFlat ? 'text-orange-400' : 'text-pink-500'}>{noteName}</span>
                            </div>
                            <div className="text-cyan-500/80 font-mono-tech text-xs mb-4">{pitch} Hz</div>
                            <div className="w-full max-w-xs px-8 relative h-10 flex items-center">
                                <div className="absolute inset-x-8 top-1/2 h-px bg-gray-700 flex justify-between">
                                    {[-50, -25, 0, 25, 50].map(tick => (<div key={tick} className={`h-2 w-px ${tick === 0 ? 'bg-cyan-400 h-4 -mt-2' : 'bg-gray-600 -mt-1'}`}></div>))}
                                </div>
                                <div className={`absolute top-1/2 -mt-3 w-6 h-6 border-2 bg-black rotate-45 transition-all duration-100 flex items-center justify-center ${isInTune ? 'border-green-400 shadow-[0_0_15px_#39ff14]' : isFlat ? 'border-orange-500' : 'border-pink-500'}`} style={{ left: `calc(50% + ${Math.max(Math.min(cents * 2, 100), -100)}px - 12px)` }}>
                                    <div className={`w-1.5 h-1.5 rounded-full ${isInTune ? 'bg-green-400' : isFlat ? 'bg-orange-500' : 'bg-pink-500'}`}></div>
                                </div>
                            </div>
                            <div className="flex justify-between w-full max-w-[200px] px-2 mt-1 text-[8px] text-gray-500 font-mono-tech"><span>BAJO</span><span>ALTO</span></div>
                        </>
                    ) : (
                        <div className="text-gray-600 font-mono-tech animate-pulse text-xs">ESPERANDO SEÑAL...</div>
                    )}
                </div>
            </div>
        </div>
    );
};

const CustomizationScreen = ({ currentBg, currentSkin, onUpdatePrefs, onBack }) => {
  const [tab, setTab] = useState('backgrounds'); 

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-300">
      <div className="flex items-center gap-4 mb-6 p-2 shrink-0 border-b border-white/10 pb-4">
        <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-full transition-colors"><ChevronLeft className="text-white" /></button>
        <h2 className="text-2xl font-head text-white tracking-widest">CONFIGURACIÓN DEL <span className="text-cyan-400">SISTEMA</span></h2>
      </div>

      <div className="flex p-1 bg-black/40 border border-white/10 rounded-none mx-2 mb-6">
        <button onClick={() => setTab('backgrounds')} className={`flex-1 py-3 text-sm font-head tracking-widest transition-all flex items-center justify-center gap-2 ${tab === 'backgrounds' ? 'bg-cyan-500/20 text-cyan-400 border-b-2 border-cyan-400' : 'text-gray-500 hover:text-white'}`}><Layout size={16} /> ENTORNO</button>
        <button onClick={() => setTab('skins')} className={`flex-1 py-3 text-sm font-head tracking-widest transition-all flex items-center justify-center gap-2 ${tab === 'skins' ? 'bg-magenta-500/20 text-magenta-400 border-b-2 border-magenta-400' : 'text-gray-500 hover:text-white'}`} style={tab === 'skins' ? {color: '#d946ef', borderColor: '#d946ef', backgroundColor: 'rgba(217, 70, 239, 0.1)'} : {}}><Guitar size={16} /> APARIENCIA</button>
      </div>

      <div className="flex-1 overflow-y-auto pb-20 custom-scrollbar px-2">
        {tab === 'backgrounds' ? (
          <div className="grid grid-cols-2 gap-4">
            {BACKGROUNDS.map(bg => (
              <button key={bg.id} onClick={() => onUpdatePrefs(bg.id, currentSkin)} className={`relative h-32 rounded-lg overflow-hidden border transition-all group ${currentBg === bg.id ? 'border-cyan-400 shadow-[0_0_15px_rgba(0,243,255,0.4)]' : 'border-gray-800 hover:border-gray-600'}`}>
                <div className={`w-full h-full ${bg.css}`} style={bg.style}></div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent flex items-end justify-center p-3">
                  <span className="font-head text-white text-xs tracking-widest group-hover:text-cyan-400 transition-colors">{bg.name.toUpperCase()}</span>
                </div>
                {currentBg === bg.id && <div className="absolute top-2 right-2 bg-cyan-500 text-black rounded-sm p-0.5"><Check size={12} /></div>}
              </button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {SKINS.map(skin => (
              <button key={skin.id} onClick={() => onUpdatePrefs(currentBg, skin.id)} className={`relative p-4 rounded-lg border transition-all flex items-center gap-4 bg-black/60 backdrop-blur-md ${currentSkin === skin.id ? 'border-magenta-500 shadow-[0_0_15px_rgba(255,0,255,0.3)]' : 'border-gray-800 hover:border-gray-600'}`}>
                <div className="w-16 h-20 rounded border flex flex-col items-center justify-center text-[10px]" style={{ backgroundColor: skin.cardBg, borderColor: skin.strings }}>
                  <div className="w-full h-full relative opacity-80">
                      <div className="absolute inset-x-2 top-2 bottom-2 border-l border-r" style={{borderColor: skin.strings}}></div>
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full" style={{backgroundColor: skin.dots}}></div>
                  </div>
                </div>
                <div className="text-left flex-1">
                  <h3 className="font-head text-lg text-white" style={{color: skin.text}}>{skin.name}</h3>
                  <p className="text-xs text-gray-500 font-mono">MOD VISUAL</p>
                </div>
                {currentSkin === skin.id && <div className="text-magenta-500"><Check size={20} /></div>}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

const LibraryScreen = ({ onSelectChord, onBack }) => {
  const keys = Object.keys(DIATONIC_MAP); const [expandedKey, setExpandedKey] = useState(null);
  const getVariantsForKey = (rootKey) => Object.keys(CHORD_DATA).filter(key => CHORD_DATA[key].root === rootKey).map(key => CHORD_DATA[key]);
  return (
    <div className="flex flex-col h-full animate-in fade-in duration-300">
      <div className="flex items-center gap-4 mb-6 p-2 shrink-0 border-b border-white/10 pb-4">
        <button onClick={expandedKey ? () => setExpandedKey(null) : onBack} className="p-2 hover:bg-white/10 rounded-full transition-colors"><ChevronLeft className="text-white" /></button>
        <h2 className="text-2xl font-head text-white tracking-widest">{expandedKey ? `TONALIDAD: ${expandedKey}` : "BASE DE DATOS"}</h2>
      </div>
      <div className="flex-1 overflow-y-auto pb-8 pr-1 custom-scrollbar">
        {expandedKey ? (
          <div className="grid grid-cols-2 gap-3 pb-20">
            {getVariantsForKey(expandedKey).map((chord, idx) => (
              <button key={idx} onClick={() => onSelectChord(chord)} className="cyber-box p-4 rounded text-left active:scale-95 flex flex-col items-start gap-1 group hover:border-cyan-400 transition-colors">
                <span className="font-head font-bold text-white text-xl">{chord.root}</span>
                <span className="text-xs text-cyan-400 font-mono uppercase tracking-wide">{chord.type}</span>
                <div onClick={(e) => { e.stopPropagation(); playGuitarChord(chord); }} className="mt-2 w-full flex items-center justify-center p-2 rounded bg-black/40 hover:bg-cyan-500/20 transition-colors"><Volume2 size={16} className="text-gray-400 group-hover:text-cyan-400" /></div>
              </button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3 pb-20">
            {keys.map((root) => (
              <button key={root} onClick={() => setExpandedKey(root)} className="h-24 bg-black/40 border border-white/10 hover:border-cyan-400 hover:bg-cyan-900/20 transition-all rounded flex items-center justify-center active:scale-95">
                <span className="font-head font-bold text-3xl text-white">{root}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const PresetsScreen = ({ onLoadPreset, onBack }) => {
  const [presets, setPresets] = useState(getPresetsFromStorage());
  const handleDelete = (id) => { deletePresetFromStorage(id); setPresets(getPresetsFromStorage()); };

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-300">
      <div className="flex items-center gap-4 mb-6 p-2 shrink-0 border-b border-white/10 pb-4">
        <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-full transition-colors"><ChevronLeft className="text-white" /></button>
        <h2 className="text-2xl font-head text-white tracking-widest">DATOS <span className="text-green-400">GUARDADOS</span></h2>
      </div>
      <div className="flex-1 overflow-y-auto pb-20 custom-scrollbar space-y-3 p-2">
        {presets.length === 0 ? (<div className="text-center text-gray-500 mt-20 font-mono border border-dashed border-gray-700 p-10 rounded">BANCOS DE MEMORIA VACÍOS</div>) :
          presets.map(preset => (
            <div key={preset.id} className="cyber-box p-4 rounded flex justify-between items-center group hover:border-green-400 transition-colors">
              <div onClick={() => onLoadPreset(preset)} className="flex-1 cursor-pointer">
                <h3 className="font-head font-bold text-white text-lg">{preset.name}</h3>
                <p className="text-xs font-mono text-gray-400">{preset.bpm} BPM // {preset.timeSignature} // {new Date(preset.createdAt).toLocaleDateString()}</p>
              </div>
              <button onClick={() => handleDelete(preset.id)} className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-900/20 rounded"><Trash2 size={18} /></button>
            </div>
          ))}
      </div>
    </div>
  );
};

// CIRCLES SCREEN (SEQUENCER - FULL LOGIC + FUTURISTIC UI)
const CirclesScreen = ({ onBack, initialPreset = null, currentSkin }) => {
  const [selectedKey, setSelectedKey] = useState(null);
  const [progressionBars, setProgressionBars] = useState([]);
  const [activeGlobalChordIndex, setActiveGlobalChordIndex] = useState(0);
  const [showVariantPanel, setShowVariantPanel] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState(120);
  const [timeSignature, setTimeSignature] = useState("4/4");
  const [noteValueName, setNoteValueName] = useState("Negra (1/4)");
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [presetName, setPresetName] = useState("");

  useEffect(() => { if (initialPreset) { setSelectedKey('C'); setProgressionBars(initialPreset.progressionBars); setBpm(initialPreset.bpm); setTimeSignature(initialPreset.timeSignature); } }, [initialPreset]);

  // Scheduler Refs
  const nextNoteTimeRef = useRef(0);
  const currentBarIndexRef = useRef(0);
  const currentChordInBarIndexRef = useRef(0);
  const timerIDRef = useRef(null);
  const notesInQueueRef = useRef([]);
  const lookahead = 25.0; const scheduleAheadTime = 0.1;

  const getFlattenedProgression = useCallback(() => progressionBars.flatMap((bar, barIdx) => bar.map((chordData, chordIdx) => ({ ...chordData, barIdx, chordIdx }))), [progressionBars]);

  const nextNote = useCallback(() => {
    const currentBar = progressionBars[currentBarIndexRef.current]; if (!currentBar) return;
    const currentChordData = currentBar[currentChordInBarIndexRef.current];
    const secondsPerBeat = 60.0 / bpm;
    nextNoteTimeRef.current += secondsPerBeat * currentChordData.beats;
    currentChordInBarIndexRef.current++;
    if (currentChordInBarIndexRef.current >= currentBar.length) { currentChordInBarIndexRef.current = 0; currentBarIndexRef.current = (currentBarIndexRef.current + 1) % progressionBars.length; }
  }, [bpm, progressionBars]);

  const scheduleNote = useCallback((barIdx, chordIdx, time) => {
    const chordData = progressionBars[barIdx][chordIdx];
    const beatDurationMs = (60.0 / bpm) * chordData.beats;
    playGuitarChord(chordData.chord, beatDurationMs, time);
    let globalIndex = 0; for (let b = 0; b < barIdx; b++) globalIndex += progressionBars[b].length; globalIndex += chordIdx;
    notesInQueueRef.current.push({ globalIndex: globalIndex, time: time });
  }, [progressionBars, bpm]);

  const scheduler = useCallback(() => {
    if (progressionBars.length === 0) return;
    while (nextNoteTimeRef.current < audioCtx.currentTime + scheduleAheadTime) { scheduleNote(currentBarIndexRef.current, currentChordInBarIndexRef.current, nextNoteTimeRef.current); nextNote(); }
  }, [scheduleNote, nextNote, progressionBars]);

  useEffect(() => {
    if (isPlaying && progressionBars.length > 0) {
      if (audioCtx.state === 'suspended') audioCtx.resume();
      currentBarIndexRef.current = 0; currentChordInBarIndexRef.current = 0; nextNoteTimeRef.current = audioCtx.currentTime + 0.05; notesInQueueRef.current = [];
      timerIDRef.current = setInterval(scheduler, lookahead); return () => clearInterval(timerIDRef.current);
    } else { if (timerIDRef.current) clearInterval(timerIDRef.current); }
  }, [isPlaying, progressionBars.length, scheduler]);

  useLayoutEffect(() => {
    let animationFrameId;
    const draw = () => {
      const currentTime = audioCtx.currentTime;
      while (notesInQueueRef.current.length && notesInQueueRef.current[0].time < currentTime) {
        const currentNote = notesInQueueRef.current[0];
        setActiveGlobalChordIndex((prev) => currentNote.globalIndex !== prev ? currentNote.globalIndex : prev);
        notesInQueueRef.current.shift();
      }
      if (isPlaying) animationFrameId = requestAnimationFrame(draw);
    };
    if (isPlaying) animationFrameId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animationFrameId);
  }, [isPlaying]);

  const getBeatsPerBar = () => TIME_SIGNATURES[timeSignature].beatsPerBar;
  const addToProgression = (chordKey) => {
    if (!CHORD_DATA[chordKey]) return;
    const chord = CHORD_DATA[chordKey];
    const beatsToAdd = RHYTHM_VALUES[noteValueName];
    const maxBeats = getBeatsPerBar();
    setProgressionBars(prevBars => {
      const newBars = [...prevBars]; let lastBar = newBars.length > 0 ? newBars[newBars.length - 1] : null; let currentBarBeats = 0;
      if (lastBar) { currentBarBeats = lastBar.reduce((sum, c) => sum + c.beats, 0); }
      if (lastBar && (currentBarBeats + beatsToAdd <= maxBeats + 0.01)) { lastBar.push({ chord, beats: beatsToAdd, rootKey: chordKey }); } else { newBars.push([{ chord, beats: beatsToAdd, rootKey: chordKey }]); }
      return newBars;
    });
    playGuitarChord(chord, (60 / bpm) * beatsToAdd);
  };
  const clearProgression = () => { setIsPlaying(false); setProgressionBars([]); setActiveGlobalChordIndex(0); setShowVariantPanel(false); };
  const removeChord = (barIdx, chordIdx) => { setProgressionBars(prevBars => { const newBars = [...prevBars]; newBars[barIdx].splice(chordIdx, 1); if (newBars[barIdx].length === 0) newBars.splice(barIdx, 1); return newBars; }); setActiveGlobalChordIndex(0); };
  const changeActiveChordVariant = (newType) => {
    const flatProg = getFlattenedProgression(); if (flatProg.length === 0) return;
    const activeItem = flatProg[activeGlobalChordIndex]; if (!activeItem) return;
    const rootBase = activeItem.rootKey.split('-')[0]; const newChordKey = `${rootBase}-${newType}`; const newChordData = CHORD_DATA[newChordKey];
    if (newChordData) { setProgressionBars(prevBars => { const newBars = [...prevBars]; newBars[activeItem.barIdx][activeItem.chordIdx] = { ...newBars[activeItem.barIdx][activeItem.chordIdx], chord: newChordData, rootKey: newChordKey }; return newBars; }); }
  };
  const handleSavePreset = () => { if (presetName.trim() === "") return alert("Ponle un nombre"); savePresetToStorage(presetName, progressionBars, bpm, timeSignature); setShowSaveModal(false); setPresetName(""); alert("¡Canción guardada!"); };

  if (!selectedKey && !initialPreset) {
    return (
      <div className="flex flex-col h-full animate-in fade-in duration-300">
        <div className="flex items-center gap-4 mb-6 p-2 shrink-0 border-b border-white/10 pb-4">
           <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-full transition-colors"><ChevronLeft className="text-white" /></button>
           <h2 className="text-2xl font-head text-white tracking-widest">INICIAR <span className="text-magenta-400">TONALIDAD</span></h2>
        </div>
        <div className="grid grid-cols-3 gap-3 p-2 overflow-y-auto pb-20 custom-scrollbar">{Object.keys(DIATONIC_MAP).map(key => (<button key={key} onClick={() => setSelectedKey(key)} className="bg-black/40 hover:bg-magenta-900/30 border border-white/10 hover:border-magenta-500 p-4 rounded-lg flex flex-col items-center justify-center gap-1 transition-all active:scale-95"><span className="text-2xl font-head font-bold text-white">{key}</span></button>))}</div>
      </div>
    );
  }

  const flatProgression = getFlattenedProgression();
  const activeChordData = flatProgression[activeGlobalChordIndex];

  return (
    <div className="flex flex-col h-full animate-in slide-in-from-right duration-300 relative">
      <div className="flex items-center justify-between p-4 border-b border-white/10 bg-black/20 backdrop-blur-sm">
        <button onClick={() => { setSelectedKey(null); onBack(); }} className="flex items-center gap-2 text-cyan-400 hover:text-white font-head text-sm tracking-widest"><ChevronLeft size={16} /> CANCELAR</button>
        {selectedKey && <div className="px-3 py-1 bg-magenta-900/30 border border-magenta-500/30 rounded text-xs font-mono text-magenta-400 shadow-[0_0_10px_rgba(255,0,255,0.2)]">TONO: {selectedKey}</div>}
      </div>
      <div className="flex-1 flex flex-col items-center justify-center min-h-[220px] relative">
        {progressionBars.length > 0 && activeChordData ? (
          <div className="relative transform scale-90">
            <GuitarChord chord={activeChordData.chord} skin={SKINS.find(s => s.id === currentSkin) || SKINS[0]} />
            {!isPlaying && (<button onClick={() => setShowVariantPanel(!showVariantPanel)} className={`absolute -right-4 top-0 p-3 rounded-full shadow-lg border transition-all ${showVariantPanel ? 'bg-cyan-500 border-cyan-400 text-black' : 'bg-black border-gray-600 text-gray-400'}`}><Settings2 size={18} /></button>)}
          </div>
        ) : (<div className="text-gray-600 font-head text-sm tracking-widest text-center border-2 border-dashed border-gray-800 p-8 rounded-xl"><Grid size={32} className="mx-auto mb-4 opacity-50"/>SIN DATOS DE SECUENCIA<br/><span className="text-xs font-mono text-gray-700">Añade Acordes Abajo</span></div>)}
      </div>

      <div className="bg-slate-900/90 backdrop-blur-xl border-t border-cyan-500/20 p-4 pb-8 flex flex-col gap-4 shadow-2xl z-20">
        {progressionBars.length > 0 && (
          <div className="flex gap-4 overflow-x-auto pb-4 pt-2 custom-scrollbar min-h-[60px]">
            {progressionBars.map((bar, barIdx) => {
              let globalIdxCounter = 0; for (let i = 0; i < barIdx; i++) globalIdxCounter += progressionBars[i].length;
              return (
                <div key={barIdx} className="relative flex-shrink-0">
                  <span className="absolute -top-3 left-0 text-gray-600 text-[10px] font-bold font-mono">COMPÁS {barIdx + 1}</span>
                  <div className="flex gap-1 bg-black/40 p-1 rounded border border-white/5" style={{ minWidth: '80px' }}>
                    {bar.map((chordData, chordIdx) => {
                      const currentGlobalIndex = globalIdxCounter + chordIdx; const flexValue = chordData.beats * 2;
                      return (
                        <div key={chordIdx} className="relative group" style={{ flexGrow: flexValue, flexBasis: 0 }}>
                          <button onClick={() => { setActiveGlobalChordIndex(currentGlobalIndex); setShowVariantPanel(true); playGuitarChord(chordData.chord); }}
                            className={`w-full px-1 py-1 rounded text-xs font-head font-bold border transition-all truncate ${currentGlobalIndex === activeGlobalChordIndex ? 'bg-cyan-600 border-cyan-400 text-black shadow-[0_0_10px_rgba(0,243,255,0.5)]' : 'bg-gray-800 border-gray-700 text-gray-400'}`}>
                            {chordData.chord.root}<span className="text-[9px] ml-0.5 font-normal opacity-70 hidden sm:inline">{chordData.chord.type}</span>
                          </button>
                          {!isPlaying && <button onClick={(e) => { e.stopPropagation(); removeChord(barIdx, chordIdx); }} className="absolute -top-2 -right-1 bg-red-500 rounded-full p-0.5 text-white opacity-0 group-hover:opacity-100 z-10"><X size={8} /></button>}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {!showVariantPanel && (
          <div className="bg-black/30 p-3 rounded border border-white/5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-cyan-400"><Clock size={16} /><span className="text-xs font-head tracking-wider">SINCRONIZACIÓN TEMPO</span></div>
              <span className="text-xl font-mono text-white font-bold">{bpm} <span className="text-xs text-gray-500">BPM</span></span>
            </div>
            <input type="range" min="40" max="240" step="1" value={bpm} onChange={(e) => setBpm(parseInt(e.target.value))} className="w-full h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-cyan-400 mb-4" />
            <div className="flex gap-2">
              <select value={timeSignature} onChange={(e) => { setTimeSignature(e.target.value); setProgressionBars([]); }} className="bg-black text-cyan-400 text-xs font-mono rounded p-2 border border-gray-700 flex-1">{Object.keys(TIME_SIGNATURES).map(ts => <option key={ts} value={ts}>{ts}</option>)}</select>
              <select value={noteValueName} onChange={(e) => setNoteValueName(e.target.value)} className="bg-black text-magenta-400 text-xs font-mono rounded p-2 border border-gray-700 flex-[2]">{Object.keys(RHYTHM_VALUES).map(val => <option key={val} value={val}>{val} [{RHYTHM_VALUES[val]}t]</option>)}</select>
            </div>
          </div>
        )}

        {showVariantPanel && activeChordData && !isPlaying ? (
          <div className="bg-black/60 p-3 rounded border border-cyan-500/30 animate-in slide-in-from-bottom-2">
            <div className="flex justify-between items-center mb-2"><p className="text-xs text-cyan-300 font-head uppercase tracking-widest">SELECCIÓN DE VARIANTE</p><button onClick={() => setShowVariantPanel(false)} className="text-xs text-gray-500 hover:text-white font-mono">CERRAR</button></div>
            <div className="grid grid-cols-4 gap-2">
              {VARIANTS.map((variant) => {
                const rootBase = activeChordData.rootKey.split('-')[0]; const isAvailable = CHORD_DATA[`${rootBase}-${variant}`]; const isCurrent = activeChordData.chord.type === variant;
                return (<button key={variant} disabled={!isAvailable} onClick={() => { changeActiveChordVariant(variant); playGuitarChord(CHORD_DATA[`${rootBase}-${variant}`]); }} className={`py-2 px-1 rounded text-[10px] font-mono border transition-colors ${isCurrent ? 'bg-cyan-600 border-cyan-400 text-black' : isAvailable ? 'bg-gray-800 border-gray-600 text-gray-300' : 'bg-black/50 opacity-30 cursor-not-allowed'}`}>{variant}</button>)
              })}
            </div>
          </div>
        ) : !isPlaying && selectedKey ? (
          <div className="space-y-2">
            <p className="text-xs text-gray-500 font-head uppercase tracking-widest">MATRIZ DE ENTRADA ({RHYTHM_VALUES[noteValueName]}t)</p>
            <div className="flex flex-wrap gap-1 justify-center">
              {DIATONIC_MAP[selectedKey].map((chordKey, i) => { const chord = CHORD_DATA[chordKey]; if (!chord) return null; return (<button key={i} onClick={() => addToProgression(chordKey)} className="flex-1 min-w-[14%] flex flex-col items-center justify-center bg-gray-800/80 hover:bg-cyan-900 border border-gray-700 active:border-cyan-400 py-2 rounded transition-colors group"><span className="text-[8px] text-gray-500 font-mono">{DEGREES[i]}</span><span className="text-[10px] font-bold text-white group-hover:text-cyan-400 font-head leading-none mt-1">{chord.root}</span></button>); })}
            </div>
          </div>
        ) : null}

        <div className="flex items-center gap-2 pt-2 border-t border-white/5 mt-1">
          <button onClick={() => setIsPlaying(!isPlaying)} disabled={progressionBars.length === 0} className={`flex-[2] py-4 rounded font-head font-bold tracking-widest flex items-center justify-center gap-2 clip-path-polygon ${progressionBars.length === 0 ? 'bg-gray-800 text-gray-600 cursor-not-allowed' : isPlaying ? 'bg-yellow-500 text-black shadow-[0_0_15px_rgba(252,238,10,0.4)]' : 'bg-cyan-600 text-black hover:bg-cyan-500 shadow-[0_0_15px_rgba(0,243,255,0.4)]'}`}>{isPlaying ? <><Pause size={18} /> DETENER</> : <><Play size={18} /> EJECUTAR</>}</button>
          {!isPlaying && progressionBars.length > 0 && <button onClick={() => setShowSaveModal(true)} className="flex-1 py-4 bg-magenta-600 hover:bg-magenta-500 text-white rounded font-head font-bold flex items-center justify-center gap-1 clip-path-polygon"><Save size={18} /> GUARDAR</button>}
          {!isPlaying && <button onClick={clearProgression} className="p-4 bg-gray-800 text-gray-400 hover:text-red-400 rounded"><Trash2 size={20} /></button>}
        </div>
      </div>
      
      {showSaveModal && (
        <div className="absolute inset-0 bg-black/90 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
          <div className="cyber-box p-6 rounded w-full max-w-sm">
            <h3 className="text-lg font-head text-white mb-4">GUARDAR SECUENCIA</h3>
            <input type="text" placeholder="NOMBRE DEL ARCHIVO..." value={presetName} onChange={(e) => setPresetName(e.target.value)} className="w-full p-3 bg-black/50 text-cyan-400 font-mono border border-gray-700 focus:border-cyan-500 outline-none mb-4" autoFocus />
            <div className="flex gap-3">
              <button onClick={() => setShowSaveModal(false)} className="flex-1 py-3 bg-gray-800 text-gray-300 font-head text-xs hover:bg-gray-700">CANCELAR</button>
              <button onClick={handleSavePreset} className="flex-1 py-3 bg-cyan-600 text-black font-head text-xs font-bold hover:bg-cyan-500">CONFIRMAR</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function App() {
  const [currentView, setCurrentView] = useState('home');
  const [selectedChord, setSelectedChord] = useState(null);
  const [presetToLoad, setPresetToLoad] = useState(null);
  
  // Estado para Personalización (Persistente)
  const [bgId, setBgId] = useState('bg-cyber-city');
  const [skinId, setSkinId] = useState('holo-cyan');

  // Cargar preferencias
  useEffect(() => {
    const prefs = getPrefsFromStorage();
    setBgId(prefs.bgId);
    setSkinId(prefs.skinId);
  }, []);

  // --- GESTIÓN ROBUSTA DEL HISTORIAL (BOTÓN ATRÁS) ---
  useEffect(() => {
    // Asegurar estado inicial en el historial
    const ensureHistoryState = () => {
        if (!window.history.state) {
            window.history.replaceState({ view: 'home' }, '');
        }
    };
    ensureHistoryState();

    const handlePopState = (event) => {
      if (event.state && event.state.view) {
        setCurrentView(event.state.view);
      } else {
        // Si no hay estado (ej: usuario borró historial o recarga forzada), volver a home
        setCurrentView('home');
        window.history.replaceState({ view: 'home' }, '');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const updatePrefs = (newBgId, newSkinId) => {
    setBgId(newBgId);
    setSkinId(newSkinId);
    savePrefsToStorage(newBgId, newSkinId);
  };

  const currentBgObj = BACKGROUNDS.find(b => b.id === bgId) || BACKGROUNDS[0];

  // Navegación con pushState para crear historial
  const handleNav = (view) => {
    if (view === currentView) return;
    window.history.pushState({ view }, '');
    setCurrentView(view);
  };

  const handleSelectChord = (chord) => { 
    if (chord) { 
      setSelectedChord(chord); 
      handleNav('viewer'); 
    } 
  };

  const handleLoadPreset = (preset) => { 
    setPresetToLoad(preset); 
    handleNav('circles'); 
  };

  return (
    <div className={`flex flex-col items-center min-h-[100dvh] font-body overflow-hidden relative transition-colors duration-500 ${currentBgObj.css}`} style={currentBgObj.style}>
      <style>{GLOBAL_STYLES}</style>
      
      {/* Efecto Scanline Global */}
      <div className="absolute inset-0 scanline-overlay pointer-events-none opacity-20 z-50"></div>

      <div className="w-full max-w-xl h-[100dvh] flex flex-col relative z-10 overflow-y-auto custom-scrollbar scroll-smooth">
        {currentView === 'home' && (<HomeScreen onNavigate={handleNav} />)}
        {currentView === 'customization' && (<CustomizationScreen currentBg={bgId} currentSkin={skinId} onUpdatePrefs={updatePrefs} onBack={() => window.history.back()} />)}
        {currentView === 'library' && (<LibraryScreen onSelectChord={handleSelectChord} onBack={() => window.history.back()} />)}
        {currentView === 'circles' && (<CirclesScreen onBack={() => { window.history.back(); setPresetToLoad(null); }} initialPreset={presetToLoad} currentSkin={skinId} />)}
        {currentView === 'presets' && (<PresetsScreen onLoadPreset={handleLoadPreset} onBack={() => window.history.back()} />)}
        {currentView === 'tuner' && (<TunerScreen onBack={() => window.history.back()} />)}
        {currentView === 'viewer' && selectedChord && (
            <div className="flex flex-col h-full p-4 animate-in slide-in-from-right duration-300">
                <div className="flex items-center gap-4 mb-6 border-b border-white/10 pb-4">
                  <button onClick={() => window.history.back()} className="p-2 hover:bg-white/10 rounded-full transition-colors"><ChevronLeft className="text-white"/></button>
                  <h2 className="text-2xl font-head text-white tracking-widest">ANÁLISIS <span className="text-cyan-400">VISUAL</span></h2>
                </div>
                <div className="flex-1 flex flex-col items-center justify-start pt-10">
                    <GuitarChord chord={selectedChord} skin={SKINS.find(s => s.id === skinId)} />
                    <button onClick={() => playGuitarChord(selectedChord)} className="mt-12 w-full cyber-btn py-4 flex items-center justify-center gap-2 bg-cyan-600 text-black font-head font-bold shadow-[0_0_20px_rgba(0,243,255,0.3)] hover:bg-cyan-500"><Volume2 /> AUDICIÓN DE ACORDE</button>
                    <div className="mt-8 cyber-box p-6 w-full text-center rounded border-l-2 border-magenta-500">
                        <h4 className="text-magenta-400 font-head text-xs uppercase tracking-[0.3em] mb-2">INSTRUCCIONES</h4>
                        <p className="text-sm text-gray-300 font-mono leading-relaxed">{selectedChord.barres ? "CEJILLA: USA EL DEDO ÍNDICE A TRAVÉS DE LAS CUERDAS." : "POSICIÓN ESTÁNDAR: COLOCA LOS DEDOS SEGÚN SE INDICA."}</p>
                    </div>
                </div>
            </div>
        )}
      </div>

      <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-0 bg-black/40"></div>
    </div>
  );
}