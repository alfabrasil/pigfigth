
import './core/constants.js';
import './core/state.js';
import './core/utils.js';
import './wallet/wallet.js';
import './characters/renderer.js';
import './store/store.js';
import './characters/lab.js';
import './ui/modals.js';
import './arena/1v1/view.js';
import './arena/3v3/view.js';
import './arena/engine.js';

import { LabSystem } from './characters/lab.js';
import { renderLoja, renderMochila } from './store/store.js';
import { render1v1 } from './arena/1v1/view.js';
import { render3v3 } from './arena/3v3/view.js';
import { state, ownedPigs } from './core/state.js';
import { updateWalletUI, walletPFC } from './wallet/wallet.js';
import { Store } from './store/store.js';
import { AudioManager } from './core/audio.js';

// --- NAVEGAÇÃO E ABAS ---
export function switchTab(tabId) {
    ['tab-main', 'tab-loja', 'tab-mochila', 'tab-lab', 'tab-mais'].forEach(id => document.getElementById(id).classList.add('hidden'));
    document.getElementById(`tab-${tabId}`).classList.remove('hidden');
    
    document.querySelectorAll('button[id^="nav-"]').forEach(btn => {
        if (btn.id !== 'nav-luta') {
            btn.classList.remove('text-yellow-500', 'text-white');
            btn.classList.add('text-gray-500');
        }
    });
    if(tabId !== 'main') {
        const activeNav = document.getElementById(`nav-${tabId}`);
        if(activeNav) {
            activeNav.classList.remove('text-gray-500');
            activeNav.classList.add('text-yellow-500');
        }
    }

    if(tabId === 'loja') renderLoja();
    if(tabId === 'mochila') renderMochila();
    if(tabId === 'main') renderMainStage();
    if(tabId === 'lab') LabSystem.init();
}

export function renderMainStage() {
    if(state.mode === '1V1') {
        render1v1();
    } else {
        render3v3();
    }
}

export function setMode(m) {
    state.mode = m;
    document.getElementById('btn-1v1').className = m === '1V1' ? 'px-4 py-1 rounded-full text-sm font-bold bg-yellow-400 text-black' : 'px-4 py-1 rounded-full text-sm font-bold text-gray-400';
    document.getElementById('btn-3v3').className = m === '3V3' ? 'px-4 py-1 rounded-full text-sm font-bold bg-yellow-400 text-black' : 'px-4 py-1 rounded-full text-sm font-bold text-gray-400';
    document.getElementById('selection-lineage-container').style.display = m === '1V1' ? 'block' : 'none';
    document.getElementById('selection-paint-container').style.display = m === '1V1' ? 'block' : 'none';
    renderMainStage();
}

export function setLineage(l) { 
    state.lineage = l; 
    ['fogo','terra','agua','ar'].forEach(id => {
        const el = document.getElementById(`lin-${id}`);
        if (!el) return;
        if (el.classList.contains('border-yellow-400')) {
            el.classList.replace('border-yellow-400', 'border-[#1F2937]');
        } else {
            el.classList.remove('border-yellow-400');
            el.classList.add('border-[#1F2937]');
        }
    });
    const selected = document.getElementById(`lin-${l}`);
    if (selected) {
        if (selected.classList.contains('border-[#1F2937]')) {
            selected.classList.replace('border-[#1F2937]', 'border-yellow-400');
        } else {
            selected.classList.add('border-yellow-400');
        }
    }
    renderMainStage(); 
}
export function setPaint(p) { 
    state.paint = p; 
    ['red','blue','green','gold'].forEach(color => {
        const el = document.getElementById(`paint-${color}`);
        if (!el) return;
        if (el.classList.contains('border-yellow-400')) {
            el.classList.replace('border-yellow-400', 'border-transparent');
        }
        if (el.classList.contains('border-gray-400')) {
            el.classList.replace('border-gray-400', 'border-transparent');
        } else {
            el.classList.add('border-transparent');
        }
    });
    const selected = document.getElementById(`paint-${p}`);
    if (selected) {
        if (selected.classList.contains('border-transparent')) {
            selected.classList.replace('border-transparent', 'border-yellow-400');
        } else if (selected.classList.contains('border-gray-400')) {
            selected.classList.replace('border-gray-400', 'border-yellow-400');
        } else {
            selected.classList.add('border-yellow-400');
        }
    }
    renderMainStage(); 
}
export function setBet(b) { 
    state.bet=b; 
    [500, 1000, 5000].forEach(v => document.getElementById(`bet-${v}`).classList.replace('border-yellow-400', 'border-[#1F2937]'));
    document.getElementById(`bet-${b}`).classList.replace('border-[#1F2937]', 'border-yellow-400');
}

export function returnToSite() {
    Store.showToast("REDIRECIONANDO PARA O SITE MATRIZ... 🔗");
    setTimeout(() => {
        // window.location.href = "https://seusite.com";
    }, 1500);
}

export function resetGame() {
    document.getElementById('screen-result').classList.replace('flex', 'hidden');
    document.getElementById('screen-battle').classList.replace('flex', 'hidden');
    switchTab('main');
}

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
    // Inicializa ícones
    if (window.lucide) window.lucide.createIcons();
    
    // START INITIAL STATE
    setMode('1V1'); 
    setBet(1000); 
    setLineage(state.lineage);
    setPaint(state.paint);
    updateWalletUI();

    // GLOBAL CLICK SOUND LISTENER
    document.addEventListener('click', (e) => {
        // Verifica se o alvo (ou pai) é um botão, link ou tem onclick
        if (e.target.closest('button') || e.target.closest('a') || e.target.closest('[onclick]')) {
            AudioManager.playSFX('ui-click');
        }
    });
});

// Expose globals for HTML onclicks
window.switchTab = switchTab;
window.renderMainStage = renderMainStage;
window.setMode = setMode;
window.setLineage = setLineage;
window.setPaint = setPaint;
window.setBet = setBet;
window.returnToSite = returnToSite;
window.resetGame = resetGame;
