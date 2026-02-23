
import { state, ownedPigs } from '../../core/state.js';
import { getPigSvgHtml } from '../../characters/renderer.js';
import { dataConfig } from '../../core/constants.js';

export function render1v1() {
    const v1 = document.getElementById('view-1v1');
    const v3 = document.getElementById('view-3v3');
    const actionBtn = document.getElementById('btn-main-action');

    v1.classList.remove('hidden'); v3.classList.add('hidden');
    
    // Update Hero SVG logic inline or import
    const data = dataConfig[state.lineage];
    document.getElementById('hero-title').innerText = data.name;
    document.getElementById('hero-force').innerText = data.force;
    document.getElementById('hero-type').innerText = data.name;
    document.getElementById('hero-pig-container').innerHTML = getPigSvgHtml(state.paint, state.lineage); 

    actionBtn.innerText = "PROCURAR OPONENTE";
    actionBtn.classList.remove('opacity-50', 'grayscale');
}
