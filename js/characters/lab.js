
import { ownedPigs, state, labHistoryData } from '../core/state.js';
import { getPigSvgHtml } from './renderer.js';
import { dataConfig } from '../core/constants.js';
import { walletPFC, updateWalletUI, deductPFC } from '../wallet/wallet.js';
import { renderMochila, Store } from '../store/store.js';

export const LabSystem = {
    slot1: null,
    slot2: null,
    cost: 5000,
    recipes: {
        'fogo_agua': { id: 'calda_fogo', name: 'Calda Fogo', paint: 'blue' },
        'agua_fogo': { id: 'calda_agua', name: 'Calda Água', paint: 'red' },
        'fogo_terra': { id: 'magma_bruto', name: 'Magma Bruto', paint: 'brown' },
        'terra_fogo': { id: 'magma_bruto', name: 'Magma Bruto', paint: 'brown' },
        'fogo_ar': { id: 'chama_fantasma', name: 'Chama Fantasma', paint: 'light_orange' },
        'ar_fogo': { id: 'chama_fantasma', name: 'Chama Fantasma', paint: 'light_orange' },
        'agua_terra': { id: 'raiz_viva', name: 'Raiz Viva', paint: 'teal' },
        'terra_agua': { id: 'raiz_viva', name: 'Raiz Viva', paint: 'teal' },
        'agua_ar': { id: 'nevoa_vital', name: 'Névoa Vital', paint: 'light_blue' },
        'ar_agua': { id: 'nevoa_vital', name: 'Névoa Vital', paint: 'light_blue' },
        'terra_ar': { id: 'guardiao_celeste', name: 'Guardião Celeste', paint: 'light_green' },
        'ar_terra': { id: 'guardiao_celeste', name: 'Guardião Celeste', paint: 'light_green' }
    },
    
    init() {
        this.renderSlots();
        this.renderInventory();
        this.renderHistory();
    },

    selectPig(id) {
        if (this.slot1 === id || this.slot2 === id) return;
        if (!this.slot1) this.slot1 = id;
        else if (!this.slot2) this.slot2 = id;
        else this.slot2 = id; 
        this.renderSlots();
        this.renderInventory();
    },

    unselect(slotNum) {
        if (slotNum === 1) { this.slot1 = null; }
        if (slotNum === 2) { this.slot2 = null; }
        this.renderSlots();
        this.renderInventory();
    },

    renderSlots() {
        const s1 = document.getElementById('lab-slot-1');
        const s2 = document.getElementById('lab-slot-2');
        
        if(this.slot1) {
            let p = ownedPigs.find(x => x.id === this.slot1);
            s1.innerHTML = `<div class="w-20 h-20">${getPigSvgHtml(p.paint, p.lineage)}</div>`;
            s1.classList.add('border-yellow-500'); s1.classList.remove('border-gray-600', 'border-dashed');
        } else {
            s1.innerHTML = `<span class="text-gray-600 text-3xl font-black">+</span>`;
            s1.classList.remove('border-yellow-500'); s1.classList.add('border-gray-600', 'border-dashed');
        }

        if(this.slot2) {
            let p = ownedPigs.find(x => x.id === this.slot2);
            s2.innerHTML = `<div class="w-20 h-20">${getPigSvgHtml(p.paint, p.lineage)}</div>`;
            s2.classList.add('border-yellow-500'); s2.classList.remove('border-gray-600', 'border-dashed');
        } else {
            s2.innerHTML = `<span class="text-gray-600 text-3xl font-black">+</span>`;
            s2.classList.remove('border-yellow-500'); s2.classList.add('border-gray-600', 'border-dashed');
        }
    },

    renderInventory() {
        let html = '';
        ownedPigs.forEach(pig => {
            const isSelected = (this.slot1 === pig.id || this.slot2 === pig.id);
            html += `
            <div onclick="LabSystem.selectPig(${pig.id})" class="bg-[#111726] border ${isSelected ? 'border-yellow-500 bg-yellow-900/20' : 'border-gray-800 hover:border-gray-600'} rounded-xl p-2 flex flex-col items-center shadow-lg transition-colors cursor-pointer relative">
                ${isSelected ? `<div class="absolute -top-1 -right-1 bg-yellow-500 text-black text-[8px] font-black px-1 rounded-sm z-10">SEL</div>` : ''}
                <div class="w-12 h-12 mb-1">${getPigSvgHtml(pig.paint, pig.lineage)}</div>
                <span class="font-arcade text-white text-[9px] uppercase tracking-widest text-center leading-tight">${dataConfig[pig.lineage].name}</span>
            </div>`;
        });
        if(ownedPigs.length === 0) html = '<div class="col-span-4 text-center text-gray-500 text-[10px] uppercase py-4">Nenhum porco disponível.</div>';
        document.getElementById('lab-inventory-container').innerHTML = html;
    },

    renderHistory() {
        let html = '';
        labHistoryData.forEach(h => {
            html += `
            <div class="bg-[#111726] border-l-4 border-yellow-500 rounded-r-xl p-3 flex justify-between items-center shadow-md">
                <div class="flex flex-col">
                    <span class="font-arcade text-white text-sm tracking-wider uppercase">${h.resultName}</span>
                    <span class="text-[9px] text-gray-500 font-bold uppercase tracking-widest">${h.date}</span>
                </div>
                <div class="w-10 h-10">${getPigSvgHtml(h.paint, h.lineage)}</div>
            </div>`;
        });
        if(html !== '') document.getElementById('lab-history-container').innerHTML = html;
    },

    fuse() {
        if(!this.slot1 || !this.slot2) { Store.showToast("SELECIONE 2 PORCOS!", true); return; }
        if(walletPFC < this.cost) { Store.showToast("PFC INSUFICIENTE!", true); return; }

        const p1 = ownedPigs.find(x => x.id === this.slot1);
        const p2 = ownedPigs.find(x => x.id === this.slot2);

        const recipeKey = `${p1.lineage}_${p2.lineage}`;
        const resultData = this.recipes[recipeKey];

        if(!resultData) {
            Store.showToast("COMBINAÇÃO INVÁLIDA!", true);
            return;
        }

        if(!deductPFC(this.cost)) {
            Store.showToast("PFC INSUFICIENTE!", true);
            return;
        }

        // Update global ownedPigs
        const idx1 = ownedPigs.findIndex(x => x.id === this.slot1);
        if(idx1 !== -1) ownedPigs.splice(idx1, 1);
        const idx2 = ownedPigs.findIndex(x => x.id === this.slot2);
        if(idx2 !== -1) ownedPigs.splice(idx2, 1);
        
        // Update state.team3v3
        const t1 = state.team3v3.indexOf(this.slot1);
        if(t1 !== -1) state.team3v3.splice(t1, 1);
        const t2 = state.team3v3.indexOf(this.slot2);
        if(t2 !== -1) state.team3v3.splice(t2, 1);

        if(state.lineage === p1.lineage || state.lineage === p2.lineage) {
            state.lineage = resultData.id;
            state.paint = resultData.paint;
        }

        const newPig = { id: Date.now(), lineage: resultData.id, paint: resultData.paint, level: 1, xp: 0 };
        ownedPigs.push(newPig);

        labHistoryData.unshift({
            resultName: resultData.name,
            lineage: resultData.id,
            paint: resultData.paint,
            date: new Date().toLocaleDateString('pt-BR')
        });

        this.slot1 = null; this.slot2 = null;
        Store.showToast("FUSÃO LENDÁRIA REALIZADA! 🧬");
        this.init();
    }
};

export function toggleTeam3v3(id) {
    const idx = state.team3v3.indexOf(id);
    if (idx !== -1) state.team3v3.splice(idx, 1);
    else if (state.team3v3.length < 3) state.team3v3.push(id);
    else Store.showToast("TIME COMPLETO!", true);
    renderMochila();
    // renderMainStage(); // Precisa ser chamado globalmente ou importado. Como renderMainStage está em arena.js, isso gera dependência circular.
    // Solução: window.renderMainStage
    if(window.renderMainStage) window.renderMainStage();
}

export function equip1v1(id) {
    const p = ownedPigs.find(x => x.id === id);
    state.lineage = p.lineage; state.paint = p.paint;
    renderMochila(); Store.showToast("EQUIPADO COM SUCESSO!");
    window.switchTab('main');
}

// Expose
window.LabSystem = LabSystem;
window.toggleTeam3v3 = toggleTeam3v3;
window.equip1v1 = equip1v1;
