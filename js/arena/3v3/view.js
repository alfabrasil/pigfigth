
import { state, ownedPigs } from '../../core/state.js';
import { getPigSvgHtml } from '../../characters/renderer.js';
import { dataConfig } from '../../core/constants.js';

export function render3v3() {
    const v1 = document.getElementById('view-1v1');
    const v3 = document.getElementById('view-3v3');
    const actionBtn = document.getElementById('btn-main-action');

    v1.classList.add('hidden'); v3.classList.remove('hidden');
    for(let i=0; i<3; i++) {
        const slot = document.getElementById(`slot-${i}`);
        if(state.team3v3[i]) {
            const pig = ownedPigs.find(p => p.id === state.team3v3[i]);
            slot.innerHTML = `${getPigSvgHtml(pig.paint, pig.lineage)}<div class="absolute bottom-0 left-0 right-0 bg-black/80 text-[8px] text-white font-bold text-center py-1 uppercase">${dataConfig[pig.lineage].name} LVL ${pig.level}</div>`;
            slot.classList.replace('border-gray-700', 'border-yellow-500');
            slot.classList.replace('border-dashed', 'border-solid');
        } else {
            slot.innerHTML = `<span class="text-gray-600 text-2xl">+</span>`;
            slot.classList.replace('border-yellow-500', 'border-gray-700');
            slot.classList.replace('border-solid', 'border-dashed');
        }
    }
    const isFull = state.team3v3.length === 3;
    actionBtn.innerText = isFull ? "INICIAR RINHA 3V3" : `SELEÇÃO (${state.team3v3.length}/3)`;
    if(isFull) actionBtn.classList.remove('opacity-50', 'grayscale');
    else actionBtn.classList.add('opacity-50', 'grayscale');
}
