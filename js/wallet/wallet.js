
// Estado da Wallet
export let walletPFC = 0;

export function updateWalletUI() { 
    document.getElementById('header-wallet').innerText = `${walletPFC} PFC`; 
    const m = document.getElementById('wallet-modal-pfc'); 
    if(m) {
        m.innerText = walletPFC;
        document.getElementById('wallet-modal-usd').innerText = `≈ $${(walletPFC/1000).toFixed(2)} USD`;
    }
}

export function deductPFC(amount) {
    if (walletPFC >= amount) {
        walletPFC -= amount;
        updateWalletUI();
        return true;
    }
    return false;
}

export function addPFC(amount) {
    walletPFC += amount;
    updateWalletUI();
}

export const Wallet = {
    open() { document.getElementById('modal-wallet').classList.replace('hidden', 'flex'); updateWalletUI(); lucide.createIcons(); },
    close() { document.getElementById('modal-wallet').classList.replace('flex', 'hidden'); },
    simular() { addPFC(10000); window.Store.showToast("+$10 USD DEPOSITADOS!"); },
    sacar() { if(deductPFC(10000)) { window.Store.showToast("SAQUE DE $10 USD SOLICITADO!"); } else window.Store.showToast("SALDO INSUFICIENTE", true); },
    copyAddress() { window.Store.showToast("ENDEREÇO COPIADO! 📝"); }
};

// Expose
window.walletPFC = walletPFC;
window.updateWalletUI = updateWalletUI;
window.deductPFC = deductPFC;
window.addPFC = addPFC;
window.Wallet = Wallet;

// Sincronizar variável window.walletPFC se for alterada externamente
Object.defineProperty(window, 'walletPFC', {
    get: () => walletPFC,
    set: (val) => { walletPFC = val; }
});
