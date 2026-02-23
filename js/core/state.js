
// Estado Global
export const state = { 
    mode: '3V3', 
    lineage: 'fogo', paint: 'red', bet: 1000,
    team3v3: [] 
};

// Inventário Inicial
export const inventory = { hp_potion: 0, energy: 0, shield: 0 }; 

// Histórico de Partidas
export const matchHistoryData = []; 

// Histórico do Laboratório
export const labHistoryData = []; 

// Porcos Possuídos (Inicial)
export let ownedPigs = [];

export function setOwnedPigs(newPigs) {
    ownedPigs = newPigs;
    window.ownedPigs = ownedPigs;
}

export function addPig(pig) {
    ownedPigs.push(pig);
}

export function removePig(id) {
    const idx = ownedPigs.findIndex(p => p.id === id);
    if(idx !== -1) ownedPigs.splice(idx, 1);
}

// Expose to window
window.state = state;
window.inventory = inventory;
window.matchHistoryData = matchHistoryData;
window.labHistoryData = labHistoryData;
window.ownedPigs = ownedPigs;
