
import { inventory, ownedPigs, state } from '../core/state.js';
import { getPigSvgHtml } from '../characters/renderer.js';
import { dataConfig } from '../core/constants.js';
import { walletPFC, updateWalletUI, deductPFC } from '../wallet/wallet.js';

export const Store = {
    showToast(m, err=false) {
        const t = document.createElement('div');
        t.className = `fixed top-20 left-1/2 -translate-x-1/2 ${err?'bg-red-600':'bg-green-600'} text-white font-arcade text-xs px-6 py-3 rounded-full z-[999] animate-fade-in border-2 border-white/10 shadow-xl`;
        t.innerText = m; document.body.appendChild(t);
        setTimeout(()=>t.remove(), 2500);
    },
    buyPig(l, p) {
        const hasPig = ownedPigs.find(pig => pig.lineage === l);
        if(hasPig) { this.showToast("VOCÊ JÁ TEM ESTE PORCO!", true); return; }
        
        if(deductPFC(p)) {
            const paints = { 'fogo': 'red', 'agua': 'blue', 'terra': 'green', 'ar': 'gold' };
            ownedPigs.push({ id: Date.now(), lineage: l, paint: paints[l], level: 1, xp: 0 });
            this.showToast("NOVO PORCO ADQUIRIDO!");
            setTimeout(() => window.switchTab('mochila'), 1000);
        } else {
            this.showToast("PFC INSUFICIENTE!", true);
        }
    },
    buy(id, p, n) {
        if(deductPFC(p)) {
            inventory[id]++;
            this.showToast(`COMPROU: ${n}`);
        } else {
            this.showToast("PFC INSUFICIENTE!", true);
        }
    }
};

export function renderLoja() {
    document.getElementById('store-pig-fogo').innerHTML = getPigSvgHtml('red', 'fogo');
    document.getElementById('store-pig-agua').innerHTML = getPigSvgHtml('blue', 'agua');
    document.getElementById('store-pig-terra').innerHTML = getPigSvgHtml('green', 'terra');
    document.getElementById('store-pig-ar').innerHTML = getPigSvgHtml('gold', 'ar');
}

export function renderMochila() {
    document.getElementById('mochila-items-container').innerHTML = `
        <div class="bg-[#111726] border border-gray-800 rounded-xl p-4 flex flex-col items-center shadow-lg">
            <span class="text-4xl mb-2 drop-shadow-lg">🧪</span>
            <span class="font-black text-white text-[10px] uppercase tracking-widest mb-1 text-center">Poção de HP</span>
            <span class="font-arcade text-green-400 text-sm mt-1">${inventory.hp_potion}x</span>
        </div>
        <div class="bg-[#111726] border border-gray-800 rounded-xl p-4 flex flex-col items-center shadow-lg">
            <span class="text-4xl mb-2 drop-shadow-lg">⚡</span>
            <span class="font-black text-white text-[10px] uppercase tracking-widest mb-1 text-center">Energia Extra</span>
            <span class="font-arcade text-blue-400 text-sm mt-1">${inventory.energy}x</span>
        </div>
        <div class="bg-[#111726] border border-gray-800 rounded-xl p-4 flex flex-col items-center shadow-lg col-span-2">
            <span class="text-4xl mb-2 drop-shadow-lg">🛡️</span>
            <span class="font-black text-white text-[10px] uppercase tracking-widest mb-1 text-center">Escudo de Prata</span>
            <span class="font-arcade text-gray-300 text-sm mt-1">${inventory.shield}x</span>
        </div>
    `;

    let html = '';
    ownedPigs.forEach(pig => {
        const teamIdx = state.team3v3.indexOf(pig.id);
        const isSelected = teamIdx !== -1;
        const isEquipped1v1 = (pig.lineage === state.lineage && pig.paint === state.paint && state.mode === '1V1');

        html += `
        <div class="bg-[#111726] border ${isSelected ? 'border-yellow-500' : 'border-gray-800'} rounded-xl p-3 flex items-center gap-4 relative">
            ${isSelected ? `<div class="absolute top-2 right-2 bg-yellow-500 text-black text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full">${teamIdx + 1}º</div>` : ''}
            <div class="w-16 h-16">${getPigSvgHtml(pig.paint, pig.lineage)}</div>
            <div class="flex-1">
                <h4 class="font-arcade text-white uppercase text-sm">${dataConfig[pig.lineage].name}</h4>
                <p class="text-[9px] text-gray-400 font-bold tracking-widest uppercase mb-1">NÍVEL ${pig.level} • XP ${pig.xp}</p>
                <div class="flex gap-2 mt-2">
                    ${state.mode === '1V1' 
                        ? `<button onclick="equip1v1(${pig.id})" class="flex-1 ${isEquipped1v1 ? 'bg-gray-700' : 'bg-yellow-500 text-black'} font-arcade text-[10px] py-1.5 rounded uppercase">${isEquipped1v1 ? 'EQUIPADO' : 'EQUIPAR'}</button>`
                        : `<button onclick="toggleTeam3v3(${pig.id})" class="flex-1 ${isSelected ? 'bg-red-900 text-white' : 'bg-yellow-500 text-black'} font-arcade text-[10px] py-1.5 rounded uppercase">${isSelected ? 'REMOVER' : 'SELECIONAR'}</button>`
                    }
                </div>
            </div>
        </div>`;
    });
    document.getElementById('mochila-pigs-container').innerHTML = html;
    document.getElementById('mochila-pig-count').innerText = `${ownedPigs.length}/8`;
}

// Expose
window.Store = Store;
window.renderLoja = renderLoja;
window.renderMochila = renderMochila;
