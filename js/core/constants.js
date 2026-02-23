
export const colorsMap = { 
    red: { body: '#991b1b', arm: '#7f1d1d', ear: '#7f1d1d', legs: '#d97706', snout: '#fca5a5' }, 
    blue: { body: '#1e3a8a', arm: '#1e40af', ear: '#1e40af', legs: '#d97706', snout: '#93c5fd' }, 
    green: { body: '#14532d', arm: '#166534', ear: '#166534', legs: '#d97706', snout: '#86efac' }, 
    gold: { body: '#92400e', arm: '#b45309', ear: '#b45309', legs: '#f59e0b', snout: '#fde047' },
    brown: { body: '#78350f', arm: '#451a03', ear: '#451a03', legs: '#d97706', snout: '#fca5a5' },
    light_orange: { body: '#fdba74', arm: '#f97316', ear: '#f97316', legs: '#d97706', snout: '#fca5a5' },
    teal: { body: '#0d9488', arm: '#0f766e', ear: '#0f766e', legs: '#d97706', snout: '#5eead4' },
    light_blue: { body: '#7dd3fc', arm: '#38bdf8', ear: '#38bdf8', legs: '#d97706', snout: '#bae6fd' },
    light_green: { body: '#86efac', arm: '#4ade80', ear: '#4ade80', legs: '#d97706', snout: '#bbf7d0' }
};

export const dataConfig = { 
    fogo: { name: 'FOGO', force: 100, spName: 'BOLA DE<br>FOGO', baseTail: 'fogo' }, 
    terra: { name: 'TERRA', force: 95, spName: 'TERREMOTO<br>ESMAGADOR', baseTail: 'terra' }, 
    agua: { name: 'ÁGUA', force: 90, spName: 'TSUNAMI<br>CURATIVO', baseTail: 'agua' }, 
    ar: { name: 'AR', force: 85, spName: 'FURACÃO<br>FANTASMA', baseTail: 'ar' },
    // NOVOS PORCOS FUNDIDOS:
    calda_fogo: { name: 'CALDA FOGO', force: 104, spName: 'VAPOR<br>CURATIVO', baseTail: 'fogo', passive: 'calda_fogo' },
    calda_agua: { name: 'CALDA ÁGUA', force: 103, spName: 'JATO<br>FERVENTE', baseTail: 'agua', passive: 'calda_agua' },
    magma_bruto: { name: 'MAGMA BRUTO', force: 104, spName: 'ERUPÇÃO<br>BRUTA', baseTail: 'terra', passive: 'magma_bruto' },
    chama_fantasma: { name: 'CHAMA FANT.', force: 103, spName: 'FOGO<br>FÁTUO', baseTail: 'fogo', passive: 'chama_fantasma' },
    raiz_viva: { name: 'RAIZ VIVA', force: 104, spName: 'ESPINHOS<br>VITAIS', baseTail: 'terra', passive: 'raiz_viva' },
    nevoa_vital: { name: 'NÉVOA VITAL', force: 103, spName: 'BRISA<br>MILAGRE', baseTail: 'ar', passive: 'nevoa_vital' },
    guardiao_celeste: { name: 'GUARDIÃO', force: 103, spName: 'VENTO<br>DILACERANTE', baseTail: 'ar', passive: 'guardiao_celeste' }
};

// Expose to window for compatibility
window.colorsMap = colorsMap;
window.dataConfig = dataConfig;
