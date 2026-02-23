
import { Store, renderMochila, renderLoja } from '../store/store.js';
import { walletPFC, updateWalletUI, deductPFC, addPFC } from '../wallet/wallet.js';
import { matchHistoryData } from '../core/state.js';
import { dataConfig } from '../core/constants.js';
import { AudioManager } from '../core/audio.js';

export const Challenge = {
    open() { document.getElementById('modal-challenge').classList.replace('hidden', 'flex'); lucide.createIcons(); },
    close() { document.getElementById('modal-challenge').classList.replace('flex', 'hidden'); },
    copyLink() { Store.showToast("LINK COPIADO COM SUCESSO! 🔗"); this.close(); }
};

export const Settings = {
    open() { 
        document.getElementById('modal-settings').classList.replace('hidden', 'flex'); 
        lucide.createIcons(); 
        
        // Sync checkboxes
        const chkSound = document.getElementById('chk-sound');
        const chkMusic = document.getElementById('chk-music');
        if(chkSound) chkSound.checked = AudioManager.isSoundEnabled;
        if(chkMusic) chkMusic.checked = AudioManager.isMusicEnabled;
    },
    close() { document.getElementById('modal-settings').classList.replace('flex', 'hidden'); },
    toggleSound(val) { AudioManager.toggleSound(val); },
    toggleMusic(val) { AudioManager.toggleMusic(val); },
    reset() { Store.showToast("CONTA RESETADA (Simulação)!", true); },
    logout() { Store.showToast("LOGOUT REALIZADO!"); this.close(); window.switchTab('main'); }
};

export const History = {
    open() {
        document.getElementById('modal-history').classList.replace('hidden', 'flex');
        lucide.createIcons();
        this.render();
    },
    close() { document.getElementById('modal-history').classList.replace('flex', 'hidden'); },
    render() {
        const total = matchHistoryData.length;
        const wins = matchHistoryData.filter(m => m.outcome === 'win').length;
        const recentObj = matchHistoryData[0];
        const recentProfit = recentObj ? recentObj.profitDisplay : '0 PFC';

        document.getElementById('hist-total').innerText = total;
        document.getElementById('hist-wins').innerText = wins;
        document.getElementById('hist-recent').innerText = recentProfit;

        let html = '';
        const colors = {'win': 'border-green-500', 'loss': 'border-red-500', 'draw': 'border-yellow-500'};
        const textColors = {'win': 'text-green-400', 'loss': 'text-red-400', 'draw': 'text-yellow-400'};
        const resultText = {'win': 'VITÓRIA!', 'loss': 'DERROTA', 'draw': 'EMPATE'};
        const elementIcons = { 'fogo': '🔥', 'terra': '⛰️', 'agua': '🌊', 'ar': '🌪️' };

        matchHistoryData.forEach(m => {
            let eIcon = elementIcons[dataConfig[m.element] ? dataConfig[m.element].baseTail : m.element] || '🐷';
            html += `
            <div class="flex items-center gap-4 bg-[#111726] border-l-4 ${colors[m.outcome]} rounded-r-xl p-3 relative shadow-md">
                <div class="w-10 h-10 bg-[#060913] rounded-full flex items-center justify-center text-xl shadow-inner border border-gray-800">
                    ${eIcon}
                </div>
                <div class="flex-1">
                    <h4 class="font-arcade text-lg ${textColors[m.outcome]} tracking-wider uppercase">${resultText[m.outcome]}</h4>
                    <span class="text-[9px] text-gray-500 font-bold uppercase tracking-widest">${m.time} • Modo ${m.mode}</span>
                </div>
                <div class="font-arcade text-sm ${textColors[m.outcome]} drop-shadow-md">
                    ${m.profitDisplay}
                </div>
            </div>`;
        });
        
        if(html === '') html = '<div class="text-center text-gray-500 font-bold text-[10px] uppercase py-8">Nenhuma batalha registrada.</div>';
        document.getElementById('history-list').innerHTML = html;
    }
};

export const Tournament = {
    open() {
        document.getElementById('modal-tournament').classList.replace('hidden', 'flex');
        lucide.createIcons();
        this.setTab('lobby');
    },
    close() { document.getElementById('modal-tournament').classList.replace('flex', 'hidden'); },
    setTab(tab) {
        document.getElementById('tourn-tab-lobby').classList.add('hidden');
        document.getElementById('tourn-tab-create').classList.add('hidden');
        document.getElementById('btn-tourn-lobby').className = 'flex-1 text-gray-400 font-bold text-xs py-2 rounded-md transition-colors';
        document.getElementById('btn-tourn-create').className = 'flex-1 text-gray-400 font-bold text-xs py-2 rounded-md transition-colors';
        
        if(tab === 'lobby') {
            document.getElementById('tourn-tab-lobby').classList.remove('hidden');
            document.getElementById('tourn-tab-lobby').classList.add('flex');
            document.getElementById('btn-tourn-lobby').className = 'flex-1 bg-yellow-500 text-black font-bold text-xs py-2 rounded-md transition-colors shadow-sm';
        } else {
            document.getElementById('tourn-tab-create').classList.remove('hidden');
            document.getElementById('tourn-tab-create').classList.add('flex');
            document.getElementById('btn-tourn-create').className = 'flex-1 bg-yellow-500 text-black font-bold text-xs py-2 rounded-md transition-colors shadow-sm';
        }
    },
    create() {
        const val = parseInt(document.getElementById('tourn-fee').value);
        if(isNaN(val) || val < 1000) { Store.showToast("INSCRIÇÃO MÍNIMA É 1000 PFC!", true); return; }
        if(walletPFC < val) { Store.showToast("SALDO INSUFICIENTE PARA CRIAR!", true); return; }
        deductPFC(val); // walletPFC -= val; updateWalletUI();
        Store.showToast("TORNEIO CRIADO COM SUCESSO! 👑");
        this.setTab('lobby');
    },
    join(fee) {
        if(walletPFC < fee) { Store.showToast("SALDO INSUFICIENTE PARA ENTRAR!", true); return; }
        deductPFC(fee); // walletPFC -= fee; updateWalletUI();
        Store.showToast("INSCRITO! AGUARDANDO ADVERSÁRIOS...");
    }
};

export const Ranking = {
    open() {
        document.getElementById('modal-ranking').classList.replace('hidden', 'flex');
        lucide.createIcons();
        this.render();
    },
    close() { document.getElementById('modal-ranking').classList.replace('flex', 'hidden'); },
    render() {
        const rankContainer = document.getElementById('ranking-list-container');
        // Mockup de dados do ranking
        const top10 = [
            { name: 'OReiDoPorco', pfc: 154200, isMe: false },
            { name: 'BaconKiller', pfc: 121050, isMe: false },
            { name: 'PigSmash', pfc: 98400, isMe: false },
            { name: 'GuerreiroBR', pfc: 85000, isMe: false },
            { name: 'MestreArena', pfc: 76200, isMe: false },
            { name: 'CyberPork', pfc: 65100, isMe: false },
            { name: 'FogoEterno', pfc: 54000, isMe: false },
            { name: 'AguaProfunda', pfc: 49500, isMe: false },
            { name: 'VentoX', pfc: 42000, isMe: false },
            { name: 'TerraForte', pfc: 38000, isMe: false }
        ];

        let html = '';
        top10.forEach((player, index) => {
            const pos = index + 1;
            let medal = `<span class="text-gray-500 font-black text-sm">#${pos}</span>`;
            if(pos === 1) medal = `<span class="text-yellow-400 text-xl drop-shadow-md">🥇</span>`;
            else if(pos === 2) medal = `<span class="text-gray-300 text-xl drop-shadow-md">🥈</span>`;
            else if(pos === 3) medal = `<span class="text-yellow-600 text-xl drop-shadow-md">🥉</span>`;

            html += `
            <div class="flex items-center justify-between bg-[#111726] border border-gray-800 rounded-xl p-3 shadow-md hover:border-gray-600 transition-colors">
                <div class="flex items-center gap-3">
                    <div class="w-8 flex justify-center items-center">${medal}</div>
                    <span class="font-arcade text-white uppercase text-sm tracking-widest">${player.name}</span>
                </div>
                <span class="font-arcade text-green-400 text-sm">${player.pfc.toLocaleString()} PFC</span>
            </div>`;
        });
        rankContainer.innerHTML = html;
    }
};

export const Support = {
    open() { document.getElementById('modal-support').classList.replace('hidden', 'flex'); lucide.createIcons(); },
    close() { document.getElementById('modal-support').classList.replace('flex', 'hidden'); },
    joinQueue() {
        const btn = document.getElementById('btn-join-queue');
        const status = document.getElementById('support-queue-status');
        btn.innerText = "AGUARDANDO ATENDIMENTO...";
        btn.classList.replace('bg-gray-700', 'bg-yellow-600');
        btn.classList.replace('hover:bg-gray-600', 'hover:bg-yellow-500');
        status.innerHTML = `
            <p class="text-[10px] text-gray-400 uppercase">Status da Fila atual</p>
            <p class="text-green-400 font-black text-sm uppercase mt-1 animate-pulse">Você é o próximo!</p>
        `;
        Store.showToast("Conectando ao suporte... aguarde.", false);
    }
};

// Expose
window.Challenge = Challenge;
window.Settings = Settings;
window.History = History;
window.Tournament = Tournament;
window.Ranking = Ranking;
window.Support = Support;
