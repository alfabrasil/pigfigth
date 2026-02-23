
import { state, ownedPigs, inventory, matchHistoryData } from '../core/state.js';
import { dataConfig } from '../core/constants.js';
import { getPigSvgHtml } from '../characters/renderer.js';
import { walletPFC, updateWalletUI, deductPFC, addPFC } from '../wallet/wallet.js';
import { sleep } from '../core/utils.js';
import { AudioManager } from '../core/audio.js';

let CPU_TEAM_DATA = null;

export const BattleEngine = {
    playerTeam: [], cpuTeam: [], 
    activeUnitIndex: 0, targetUnitIndex: 0,
    isPlayerTurn: true, currentArena: null,
    timerInt: null, timeLeft: 10,
    elementsIcon: { 'fogo': '🔥', 'terra': '⛰️', 'agua': '🌊', 'ar': '🌪️' },

    startMatch(arena) {
        this.currentArena = arena;
        this.playerTeam = [];
        this.cpuTeam = [];
        
        const count = state.mode === '3V3' ? 3 : 1;

        for(let i = 0; i < count; i++) {
            let pData = state.mode === '3V3' ? ownedPigs.find(p=>p.id===state.team3v3[i]) : { lineage: state.lineage, paint: state.paint };
            let pBase = dataConfig[pData.lineage].force; 
            let pScore = Math.round(pBase * (dataConfig[pData.lineage].baseTail === arena.id ? 1.25 : 1));
            this.playerTeam.push({ 
                index: i, team: 'player', name: dataConfig[pData.lineage].name, hp: pScore * 9, maxHp: pScore * 9, str: pScore, sp: 0, 
                element: pData.lineage, paint: pData.paint, spriteId: `b-p1-${i}`, baseStr: pBase, status: { burn: 0, strBuff: 0, weak: 0, shield: 0, phantomBurn: 0 } 
            });

            let cData = CPU_TEAM_DATA[i];
            let cBase = dataConfig[cData.element].force; 
            let cScore = Math.round(cBase * (cData.element === arena.id ? 1.25 : 1));
            this.cpuTeam.push({ 
                index: i, team: 'cpu', name: "CPU " + dataConfig[cData.element].name, hp: cScore * 9, maxHp: cScore * 9, str: cScore, sp: 0, 
                element: cData.element, paint: cData.paint, spriteId: `b-p2-${i}`, baseStr: cBase, status: { burn: 0, strBuff: 0, weak: 0, shield: 0, phantomBurn: 0 } 
            });
        }

        this.activeUnitIndex = 0;
        this.targetUnitIndex = 0;
        this.isPlayerTurn = true;

        document.getElementById('arena-buff-icon').innerText = arena.icon;
        document.getElementById('arena-buff-name').innerText = arena.name;
        const banner = document.getElementById('arena-buff-banner');
        const nameEl = document.getElementById('arena-buff-name');
        if (banner && nameEl) {
            const colorMap = {
                fogo: ['from-red-500','to-red-700','border-red-800'],
                agua: ['from-blue-500','to-blue-700','border-blue-800'],
                terra: ['from-green-500','to-green-700','border-green-800'],
                ar: ['from-yellow-300','to-yellow-500','border-yellow-700']
            };
            const all = ['from-red-500','to-red-700','border-red-800','from-blue-500','to-blue-700','border-blue-800','from-green-500','to-green-700','border-green-800','from-yellow-300','to-yellow-500','border-yellow-700'];
            banner.classList.remove(...all);
            const apply = colorMap[arena.id] || colorMap.ar;
            banner.classList.add(...apply);
            nameEl.classList.remove('text-black','text-white');
            if (arena.id === 'ar') nameEl.classList.add('text-black'); else nameEl.classList.add('text-white');
        }
        const screenBattle = document.getElementById('screen-battle');
        if (screenBattle) {
            const bgColors = {
                fogo: '#3f0909',
                agua: '#0b2a4a',
                terra: '#0e2b17',
                ar: '#3a2f0a'
            };
            screenBattle.style.backgroundColor = bgColors[arena.id] || '#3f0909';
        }
        
        document.getElementById('b-actions-panel').classList.replace('hidden', 'flex');
        document.getElementById('b-items-panel').classList.replace('flex', 'hidden');
        document.getElementById('btn-combat-items-toggle').innerText = 'Itens';

        this.renderBattleField();
        this.log(`ARENA ${arena.name}! LUTE!`);
        this.startTimer();
        if (!AudioManager.isMusicEnabled) {
            if (!AudioManager.battleAutoMusicUsed) {
                AudioManager.battleAutoMusicUsed = true;
                AudioManager.toggleMusic(true);
                const chkMusic = document.getElementById('chk-music');
                if (chkMusic) chkMusic.checked = true;
            }
        } else {
            AudioManager.playMusic();
        }
    },

    renderBattleField() {
        const cpuCont = document.getElementById('cpu-team-container');
        const p1Cont = document.getElementById('player-team-container');

        const getHtml = (p, isPlayer) => {
            const size = state.mode === '1V1' ? 'w-40 h-40' : 'w-24 h-24';
            const scale = !isPlayer ? 'transform -scale-x-100' : '';
            const click = !isPlayer ? `onclick="BattleEngine.setTarget(${p.index})"` : '';
            const eIcon = this.elementsIcon[dataConfig[p.element].baseTail] || '🔥';
            
            return `
            <div id="${p.spriteId}-wrapper" class="flex flex-col items-center justify-end relative cursor-pointer group" ${click}>
                <div id="${p.spriteId}-select" class="hidden absolute -top-8 text-yellow-400 animate-bounce text-3xl font-black z-30 drop-shadow-md">▼</div>
                <div id="${p.spriteId}-active" class="hidden absolute inset-0 bg-yellow-500/30 rounded-full blur-md z-0 animate-pulse"></div>
                
                <div id="${p.spriteId}" class="${size} relative z-10 flex items-center justify-center animate-float-center">
                    <div id="${p.spriteId}-glow" class="absolute inset-0 rounded-full blur-xl transition-all opacity-0"></div>
                    <div id="${p.spriteId}-container" class="w-full h-full ${scale} drop-shadow-xl relative z-10">
                        ${getPigSvgHtml(p.paint, p.element, p.hp <= 0)}
                    </div>
                    <div class="absolute -right-2 top-0 text-sm bg-[#111726] rounded-full border-2 border-gray-600 w-6 h-6 flex items-center justify-center shadow-lg z-20">${eIcon}</div>
                </div>
                
                <div class="w-16 h-1.5 bg-gray-900 rounded-full border border-gray-700 mt-2 overflow-hidden relative z-20">
                    <div id="${p.spriteId}-mini-hp" class="h-full ${isPlayer ? 'bg-blue-500' : 'bg-red-500'} bar-transition" style="width: ${(p.hp/p.maxHp)*100}%"></div>
                </div>
            </div>`;
        };

        cpuCont.innerHTML = this.cpuTeam.map(p => getHtml(p, false)).join('');
        p1Cont.innerHTML = this.playerTeam.map(p => getHtml(p, true)).join('');

        this.highlightUnits();
        this.updateHUD();
    },

    setTarget(idx) {
        if(!this.isPlayerTurn) return;
        if(this.cpuTeam[idx].hp <= 0) return;
        this.targetUnitIndex = idx;
        this.highlightUnits();
        this.updateHUD();
    },

    highlightUnits() {
        this.cpuTeam.forEach(p => { 
            const el = document.getElementById(`${p.spriteId}-select`);
            if(el) el.classList.add('hidden'); 
        });
        this.playerTeam.forEach(p => { 
            const el = document.getElementById(`${p.spriteId}-active`);
            if(el) el.classList.add('hidden'); 
        });
        
        if (this.cpuTeam[this.targetUnitIndex] && this.cpuTeam[this.targetUnitIndex].hp > 0) {
            const el = document.getElementById(`${this.cpuTeam[this.targetUnitIndex].spriteId}-select`);
            if(el) el.classList.remove('hidden');
        }
        if (this.playerTeam[this.activeUnitIndex] && this.playerTeam[this.activeUnitIndex].hp > 0 && this.isPlayerTurn) {
            const el = document.getElementById(`${this.playerTeam[this.activeUnitIndex].spriteId}-active`);
            if(el) el.classList.remove('hidden');
        }
    },

    updateHUD() {
        const attacker = this.isPlayerTurn ? this.playerTeam[this.activeUnitIndex] : this.cpuTeam[this.activeUnitIndex];
        const target = this.cpuTeam[this.targetUnitIndex];
        const mainPlayer = this.playerTeam[this.activeUnitIndex];

        this.playerTeam.forEach(p => { 
            const el = document.getElementById(`${p.spriteId}-mini-hp`); 
            if(el) el.style.width = `${Math.max(0, (p.hp/p.maxHp)*100)}%`; 
        });
        this.cpuTeam.forEach(p => { 
            const el = document.getElementById(`${p.spriteId}-mini-hp`); 
            if(el) el.style.width = `${Math.max(0, (p.hp/p.maxHp)*100)}%`; 
        });

        if(mainPlayer) {
            document.getElementById('b-p1-hp').style.width = `${Math.max(0, (mainPlayer.hp/mainPlayer.maxHp)*100)}%`;
            document.getElementById('b-p1-hp-text').innerText = `${Math.floor(Math.max(0, mainPlayer.hp))}/${mainPlayer.maxHp} HP`;
            document.getElementById('b-p1-name').innerText = state.mode === '3V3' ? `${mainPlayer.name} (Sua Vez)` : 'VOCÊ';
            document.getElementById('btn-special-text').innerHTML = dataConfig[mainPlayer.element].spName;

            const btnSp = document.getElementById('btn-special');
            const spCostText = document.getElementById('sp-cost-text');
            if (mainPlayer.sp >= 100) {
                btnSp.disabled = false;
                btnSp.classList.remove('opacity-50', 'cursor-not-allowed', 'border-yellow-500/50');
                btnSp.classList.add('animate-pulse', 'border-yellow-400', 'shadow-[0_0_20px_rgba(234,179,8,0.5)]');
                spCostText.innerText = "PRONTO!"; spCostText.className = "bg-green-500/20 text-green-400 px-1.5 rounded";
            } else {
                btnSp.disabled = true;
                btnSp.classList.add('opacity-50', 'cursor-not-allowed', 'border-yellow-500/50');
                btnSp.classList.remove('animate-pulse', 'border-yellow-400', 'shadow-[0_0_20px_rgba(234,179,8,0.5)]');
                spCostText.innerText = `${mainPlayer.sp}/100 MP`; spCostText.className = "bg-blue-500/20 text-blue-400 px-1.5 rounded";
            }
        }

        if(target) {
            document.getElementById('b-p2-hp').style.width = `${Math.max(0, (target.hp/target.maxHp)*100)}%`;
            document.getElementById('b-p2-hp-text').innerText = `${Math.floor(Math.max(0, target.hp))}/${target.maxHp}`;
            document.getElementById('b-p2-name').innerText = state.mode === '3V3' ? `${target.name} (Alvo)` : target.name;
        }

        const renderStatus = (s) => {
            let html = '';
            if(s && s.burn > 0) html += `<span class="bg-orange-500/20 text-orange-400 border border-orange-500/50 px-1 rounded text-[8px] font-bold shadow-md">🔥 QUEIMANDO</span>`;
            if(s && s.strBuff > 0) html += `<span class="bg-green-500/20 text-green-400 border border-green-500/50 px-1 rounded text-[8px] font-bold shadow-md">💪 FORÇA UP</span>`;
            if(s && s.weak > 0) html += `<span class="bg-gray-500/20 text-gray-400 border border-gray-500/50 px-1 rounded text-[8px] font-bold shadow-md">💨 FRAQUEZA</span>`;
            if(s && s.shield > 0) html += `<span class="bg-gray-500/20 text-gray-200 border border-gray-400/50 px-1 rounded text-[8px] font-bold shadow-md">🛡️ ESCUDO</span>`;
            if(s && s.phantomBurn > 0) html += `<span class="bg-purple-500/20 text-purple-400 border border-purple-500/50 px-1 rounded text-[8px] font-bold shadow-md">👻 FANTASMA</span>`;
            return html;
        };
        if(mainPlayer) document.getElementById('b-p1-status').innerHTML = renderStatus(mainPlayer.status);
        if(target) document.getElementById('b-p2-status').innerHTML = renderStatus(target.status);
    },
    
    startTimer() {
        this.timeLeft = 10;
        this.updateTimerUI();
        clearInterval(this.timerInt);
        this.timerInt = setInterval(() => {
            this.timeLeft--;
            this.updateTimerUI();
            if (this.timeLeft <= 0) {
                this.stopTimer();
                this.log("TEMPO ESGOTADO!");
                setTimeout(() => this.playerAction('attack'), 400);
            }
        }, 1000);
    },
    
    stopTimer() { clearInterval(this.timerInt); const el = document.getElementById('b-timer'); if(el) { el.innerText = '--'; el.classList.replace('text-red-400', 'text-gray-500'); el.classList.remove('bg-red-500/50', 'animate-pulse'); } },
    updateTimerUI() { const el = document.getElementById('b-timer'); if(!el) return; el.innerText = this.timeLeft + 's'; el.classList.replace('text-gray-500', 'text-red-400'); if (this.timeLeft <= 3) el.classList.add('bg-red-500/50', 'animate-pulse'); else el.classList.remove('bg-red-500/50', 'animate-pulse'); },
    log(msg) { const logEl = document.getElementById('b-log'); logEl.innerText = msg; logEl.classList.add('scale-110', 'text-white'); setTimeout(() => logEl.classList.remove('scale-110', 'text-white'), 300); },
    animateHit(targetId) { const el = document.getElementById(targetId); el.classList.add('shake', 'flash'); setTimeout(() => el.classList.remove('shake', 'flash'), 500); },

    toggleItemsPanel() {
        const actions = document.getElementById('b-actions-panel'); const items = document.getElementById('b-items-panel'); const btn = document.getElementById('btn-combat-items-toggle');
        if (actions.classList.contains('hidden')) { actions.classList.remove('hidden'); actions.classList.add('flex'); items.classList.add('hidden'); items.classList.remove('flex'); btn.innerText = 'Itens'; } 
        else { actions.classList.add('hidden'); actions.classList.remove('flex'); items.classList.remove('hidden'); items.classList.add('flex'); btn.innerText = 'Voltar'; this.renderBattleItems(); }
    },

    renderBattleItems() {
        const panel = document.getElementById('b-items-panel'); let html = '';
        if (inventory.hp_potion >= 0) html += `<button onclick="BattleEngine.useItem('hp_potion')" class="min-w-[85px] flex-1 bg-gradient-to-br from-[#1E293B] to-[#0F172A] border border-gray-600 hover:border-green-400 rounded-xl p-1.5 flex flex-col items-center justify-center gap-1 shadow-inner ${inventory.hp_potion === 0 ? 'opacity-40 cursor-not-allowed' : ''}"><span class="font-arcade text-white text-[9px] tracking-wide">POÇÃO HP</span><div class="flex gap-1.5 text-[8px] font-bold"><span class="text-green-400">CURA 40%</span><span class="bg-yellow-500 text-black px-1 rounded">${inventory.hp_potion}x</span></div></button>`;
        if (inventory.energy >= 0) html += `<button onclick="BattleEngine.useItem('energy')" class="min-w-[85px] flex-1 bg-gradient-to-br from-[#1E293B] to-[#0F172A] border border-gray-600 hover:border-blue-400 rounded-xl p-1.5 flex flex-col items-center justify-center gap-1 shadow-inner ${inventory.energy === 0 ? 'opacity-40 cursor-not-allowed' : ''}"><span class="font-arcade text-white text-[9px] tracking-wide">ENERGIA</span><div class="flex gap-1.5 text-[8px] font-bold"><span class="text-blue-400">+50 MP</span><span class="bg-yellow-500 text-black px-1 rounded">${inventory.energy}x</span></div></button>`;
        if (inventory.shield >= 0) html += `<button onclick="BattleEngine.useItem('shield')" class="min-w-[85px] flex-1 bg-gradient-to-br from-[#1E293B] to-[#0F172A] border border-gray-600 hover:border-gray-300 rounded-xl p-1.5 flex flex-col items-center justify-center gap-1 shadow-inner ${inventory.shield === 0 ? 'opacity-40 cursor-not-allowed' : ''}"><span class="font-arcade text-white text-[9px] tracking-wide">ESCUDO</span><div class="flex gap-1.5 text-[8px] font-bold"><span class="text-gray-300">BLOQUEIA 1x</span><span class="bg-yellow-500 text-black px-1 rounded">${inventory.shield}x</span></div></button>`;
        if (html === '') html = `<div class="w-full text-center text-gray-500 text-[10px] font-bold uppercase py-4">NENHUM ITEM NA MOCHILA</div>`;
        panel.innerHTML = html;
    },

    async useItem(itemId) {
        if (!this.isPlayerTurn) return;
        const attacker = this.playerTeam[this.activeUnitIndex];
        if (attacker.hp <= 0 || inventory[itemId] <= 0) return;
        
        this.isPlayerTurn = false; this.stopTimer();
        inventory[itemId]--;
        
        const el = document.getElementById(attacker.spriteId);
        const glow = document.getElementById(`${attacker.spriteId}-glow`);

        if (itemId === 'hp_potion') {
            const heal = Math.floor(attacker.maxHp * 0.4);
            attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
            this.log(`POÇÃO USADA! +${heal} HP`);
            el.classList.add('flash'); glow.style.backgroundColor = '#4ade80'; glow.style.opacity = '0.5';
            await sleep(500); glow.style.opacity = '0'; el.classList.remove('flash');
        } else if (itemId === 'energy') {
            attacker.sp = Math.min(100, attacker.sp + 50);
            this.log(`ENERGIA USADA! +50 MP`);
            el.classList.add('flash'); glow.style.backgroundColor = '#60a5fa'; glow.style.opacity = '0.5';
            await sleep(500); glow.style.opacity = '0'; el.classList.remove('flash');
        } else if (itemId === 'shield') {
            attacker.status.shield = 1;
            this.log(`ESCUDO ATIVADO!`);
            el.classList.add('flash'); glow.style.backgroundColor = '#e5e7eb'; glow.style.opacity = '0.5';
            await sleep(500); glow.style.opacity = '0'; el.classList.remove('flash');
        }
        
        this.updateHUD();
        this.renderBattleItems();
        await this.advancePlayerTurn();
    },

    calculateDamage(attacker, defender, isSpecial = false) {
        if (defender.status.shield > 0) { defender.status.shield--; return 0; }
        
        let baseDmg = (attacker.str * 0.35) * (isSpecial ? 3.5 : 1);
        
        // CORRIGIDO: checkColorAdvantage estava inline
        const rules = { 'red': 'blue', 'blue': 'green', 'green': 'gold', 'gold': 'red' };
        if(rules[attacker.paint] === defender.paint) {
            baseDmg *= 1.30;
            this.log("VANTAGEM DE COR! (+30%)");
        }

        if (attacker.status.strBuff > 0) { baseDmg *= 1.5; if(!isSpecial) attacker.status.strBuff--; }
        if (attacker.status.weak > 0) { baseDmg *= 0.5; if(!isSpecial) attacker.status.weak--; }
        return Math.max(1, Math.floor(baseDmg));
    },

    triggerPassives(attacker, defender) {
        const passiveType = dataConfig[attacker.element]?.passive;
        if(!passiveType) return;

        if (passiveType === 'calda_fogo' && (attacker.status.healStack||0) < 10) {
            let heal = Math.floor(attacker.maxHp * 0.01);
            attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
            attacker.status.healStack = (attacker.status.healStack||0) + 1;
            this.log(`PASSIVA! +${heal} HP`);
        }
        else if (passiveType === 'calda_agua') {
            let healAmp = 1 + ((attacker.status.healAmp||0) * 0.01);
            let heal = Math.floor(attacker.maxHp * 0.02 * healAmp);
            attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
            this.log(`PASSIVA AGRESSIVA! +${heal} HP`);
        }
        else if (passiveType === 'magma_bruto' && (attacker.status.hpStack||0) < 8) {
            let boost = Math.floor(attacker.maxHp * 0.01);
            attacker.maxHp += boost; attacker.hp += boost;
            attacker.status.hpStack = (attacker.status.hpStack||0) + 1;
            this.log(`PASSIVA! MAX HP UP!`);
        }
        else if (passiveType === 'chama_fantasma') {
            defender.status.phantomBurn = 1; 
            this.log(`CHAMA FANTASMA APLICADA!`);
        }
        else if (passiveType === 'raiz_viva' && (attacker.status.healAmp||0) < 6) {
            attacker.status.healAmp = (attacker.status.healAmp||0) + 1;
            this.log(`PASSIVA RAIZ! Cura Aumentada!`);
        }
        else if (passiveType === 'nevoa_vital') {
            let rate = (attacker.hp < attacker.maxHp * 0.3) ? 0.03 : 0.02;
            let healAmp = 1 + ((attacker.status.healAmp||0) * 0.01);
            let heal = Math.floor(attacker.maxHp * rate * healAmp);
            attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
            this.log(`NÉVOA VITAL! +${heal} HP`);
        }
        else if (passiveType === 'guardiao_celeste') {
            attacker.status.shield = 1;
            this.log(`DEFESA CELESTE ATIVADA!`);
        }
    },

    async castMagicFX(sourceId, targetId, element) {
        const source = document.getElementById(sourceId).getBoundingClientRect();
        const target = document.getElementById(targetId).getBoundingClientRect();
        const battleArea = document.getElementById('screen-battle').getBoundingClientRect();
        const proj = document.createElement('div');
        proj.className = 'absolute z-[300] pointer-events-none flex items-center justify-center';
        document.getElementById('screen-battle').appendChild(proj);

        const sX = source.left - battleArea.left + source.width/2; const sY = source.top - battleArea.top + source.height/2;
        const tX = target.left - battleArea.left + target.width/2; const tY = target.top - battleArea.top + target.height/2;

        const eIcon = this.elementsIcon[dataConfig[element].baseTail] || '✨';

        if (dataConfig[element].baseTail === 'fogo' || dataConfig[element].baseTail === 'agua') {
            proj.innerText = eIcon; proj.className += ' text-6xl drop-shadow-[0_0_15px_rgba(255,255,255,0.8)]';
            proj.style.left = sX + 'px'; proj.style.top = sY + 'px'; proj.style.transform = 'translate(-50%, -50%) scale(1)'; proj.style.transition = 'all 0.4s cubic-bezier(0.5, 0, 0.5, 1)'; 
            await new Promise(r => requestAnimationFrame(r));
            proj.style.left = tX + 'px'; proj.style.top = tY + 'px'; proj.style.transform = 'translate(-50%, -50%) scale(2.5) rotate(360deg)';
            await sleep(400);
        } else if (dataConfig[element].baseTail === 'terra') {
            proj.innerText = eIcon; proj.style.left = tX + 'px'; proj.className += ' drop-rock text-8xl drop-shadow-[0_10px_10px_rgba(0,0,0,0.8)]'; await sleep(500);
        } else {
            proj.innerText = eIcon; proj.style.left = tX + 'px'; proj.style.top = (tY + 20) + 'px'; proj.style.transform = 'translate(-50%, -50%)'; proj.className += ' tornado-spin text-8xl opacity-80 drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]'; await sleep(600);
        }
        proj.remove();
    },

    applyMagicEffects(attacker, defender) {
        const baseTail = dataConfig[attacker.element].baseTail;
        if (baseTail === 'fogo') { defender.status.burn = 2; this.log("CHAMAS! Inimigo Queimando!"); } 
        else if (baseTail === 'agua') { const heal = Math.floor(attacker.maxHp * 0.15); attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal); this.log(`CURA DA ÁGUA! (+${heal} HP)`); } 
        else if (baseTail === 'terra') { attacker.status.strBuff = 1; this.log("PODER DA TERRA! Força UP!"); } 
        else if (baseTail === 'ar') { defender.status.weak = 1; this.log("VENDAVAL! Inimigo Fraco!"); }
    },

    async checkDeaths() {
        this.playerTeam.forEach(p => { 
            if(p.hp <= 0) { 
                if(!p.isDead) { p.isDead = true; AudioManager.playSFX('death'); }
                document.getElementById(`${p.spriteId}-container`).innerHTML = getPigSvgHtml(p.paint, p.element, true); 
                document.getElementById(`${p.spriteId}-container`).style.transform = "rotate(-90deg) translateX(-30px)"; 
                document.getElementById(`${p.spriteId}-container`).style.filter = "grayscale(100%) brightness(0.6)"; 
            } 
        });
        this.cpuTeam.forEach(p => { 
            if(p.hp <= 0) { 
                if(!p.isDead) { p.isDead = true; AudioManager.playSFX('death'); }
                document.getElementById(`${p.spriteId}-container`).innerHTML = getPigSvgHtml(p.paint, p.element, true); 
                document.getElementById(`${p.spriteId}-container`).style.transform = "scaleX(-1) rotate(90deg) translateX(30px)"; 
                document.getElementById(`${p.spriteId}-container`).style.filter = "grayscale(100%) brightness(0.6)"; 
            } 
        });

        if (this.cpuTeam[this.targetUnitIndex].hp <= 0) {
            const nextAlive = this.cpuTeam.findIndex(c => c.hp > 0);
            if(nextAlive !== -1) { this.targetUnitIndex = nextAlive; this.highlightUnits(); }
        }
    },

    isMatchOver() {
        const pAlive = this.playerTeam.some(p => p.hp > 0);
        const cAlive = this.cpuTeam.some(c => c.hp > 0);
        return !pAlive || !cAlive;
    },

    async processEndOfTurn(entity) {
        if (entity && entity.status && entity.hp > 0) {
            if(entity.status.burn > 0) {
                const burnDmg = Math.floor(entity.maxHp * 0.08); 
                entity.hp -= burnDmg;
                entity.status.burn--;
                this.log(`🔥 QUEIMADURA! (-${burnDmg})`);
                this.animateHit(entity.spriteId);
                this.updateHUD();
                await sleep(600);
            }
            if(entity.status.phantomBurn > 0) {
                const bDmg = Math.floor(entity.maxHp * 0.02); 
                entity.hp -= bDmg;
                entity.status.phantomBurn = 0; 
                this.log(`👻 FANTASMA! (-${bDmg})`);
                this.animateHit(entity.spriteId);
                this.updateHUD();
                await sleep(600);
            }
        }
    },

    async playerAction(action) {
        if (!this.isPlayerTurn) return;
        const attacker = this.playerTeam[this.activeUnitIndex];
        const defender = this.cpuTeam[this.targetUnitIndex];
        if (attacker.hp <= 0 || defender.hp <= 0) return;
        
        this.isPlayerTurn = false; this.stopTimer(); 
        
        const attackerEl = document.getElementById(attacker.spriteId);
        const isSpecial = action === 'special';
        const dmg = this.calculateDamage(attacker, defender, isSpecial);
        
        if (isSpecial) {
            this.log(`${dataConfig[attacker.element].spName}!`);
            AudioManager.playSFX(dataConfig[attacker.element].baseTail);
            attackerEl.classList.remove('animate-float-center'); attackerEl.style.transform = 'scale(1.15)';
            const glowColors = { 'fogo': '#f97316', 'agua': '#38bdf8', 'terra': '#4ade80', 'ar': '#cbd5e1' };
            document.getElementById(`${attacker.spriteId}-glow`).style.backgroundColor = glowColors[dataConfig[attacker.element].baseTail] || '#f97316';
            document.getElementById(`${attacker.spriteId}-glow`).style.opacity = '0.5';
            
            await sleep(400); 
            await this.castMagicFX(attacker.spriteId, defender.spriteId, attacker.element);
            
            document.getElementById('screen-battle').classList.add('shake');
            this.animateHit(defender.spriteId);
            document.getElementById(`${defender.spriteId}-container`).innerHTML = getPigSvgHtml(defender.paint, defender.element, false, true); 
            
            defender.hp -= dmg; attacker.sp = 0; this.updateHUD();
            
            await sleep(300); this.applyMagicEffects(attacker, defender); this.triggerPassives(attacker, defender); this.updateHUD();
            await sleep(400); document.getElementById('screen-battle').classList.remove('shake');
            
            attackerEl.style.transform = ''; document.getElementById(`${attacker.spriteId}-glow`).style.opacity = '0';
            attackerEl.classList.add('animate-float-center');
            if (defender.hp > 0) document.getElementById(`${defender.spriteId}-container`).innerHTML = getPigSvgHtml(defender.paint, defender.element);

        } else {
            this.log(dmg === 0 ? `BLOQUEADO PELO ESCUDO!` : `ATAQUE BÁSICO! (-${dmg})`);
            AudioManager.playSFX('attack');
            attackerEl.classList.remove('animate-float-center'); attackerEl.style.transition = 'transform 0.3s cubic-bezier(0.5, 0, 0.5, 1)';
            attackerEl.style.transform = 'translateY(-30vh) scale(1.2)';
            await sleep(300); 

            this.animateHit(defender.spriteId);
            document.getElementById(`${defender.spriteId}-container`).innerHTML = getPigSvgHtml(defender.paint, defender.element, false, true);
            defender.hp -= dmg; attacker.sp = Math.min(100, attacker.sp + 34); this.updateHUD();

            await sleep(400); 
            this.triggerPassives(attacker, defender); this.updateHUD(); 
            attackerEl.style.transform = 'translateY(0) scale(1)';
            if (defender.hp > 0) document.getElementById(`${defender.spriteId}-container`).innerHTML = getPigSvgHtml(defender.paint, defender.element);
            await sleep(300); 
            attackerEl.style.transition = ''; attackerEl.classList.add('animate-float-center');
        }

        await this.checkDeaths();
        if (this.isMatchOver()) return this.endMatch();
        await this.advancePlayerTurn();
    },

    async advancePlayerTurn() {
        this.activeUnitIndex++;
        while(this.activeUnitIndex < this.playerTeam.length && this.playerTeam[this.activeUnitIndex].hp <= 0) {
            this.activeUnitIndex++;
        }

        if (this.activeUnitIndex >= this.playerTeam.length) {
            setTimeout(() => BattleEngine.executeCpuPhase(), 800);
        } else {
            this.log("PRÓXIMO PORCO!");
            this.isPlayerTurn = true;
            this.highlightUnits();
            this.updateHUD();
            this.startTimer();
        }
    },

    async executeCpuPhase() {
        for(let i=0; i<this.cpuTeam.length; i++) {
            const attacker = this.cpuTeam[i];
            if (attacker.hp <= 0) continue;

            const alivePlayers = this.playerTeam.filter(p => p.hp > 0);
            if(alivePlayers.length === 0) break;
            const defender = alivePlayers[Math.floor(Math.random() * alivePlayers.length)];

            this.activeUnitIndex = i; 
            const isSpecial = attacker.sp >= 100;
            const attackerEl = document.getElementById(attacker.spriteId);
            const dmg = this.calculateDamage(attacker, defender, isSpecial);
            
            if (isSpecial) {
                this.log(`BOSS MAGIA: ${dataConfig[attacker.element].spName}!`);
                AudioManager.playSFX(dataConfig[attacker.element].baseTail);
                attackerEl.classList.remove('animate-float-center'); attackerEl.style.transform = 'scale(1.15)';
                await sleep(400); 
                await this.castMagicFX(attacker.spriteId, defender.spriteId, attacker.element);
                
                document.getElementById('screen-battle').classList.add('shake');
                this.animateHit(defender.spriteId);
                document.getElementById(`${defender.spriteId}-container`).innerHTML = getPigSvgHtml(defender.paint, defender.element, false, true); 
                
                defender.hp -= dmg; attacker.sp = 0; this.updateHUD();
                
                await sleep(300); this.applyMagicEffects(attacker, defender); this.triggerPassives(attacker, defender); this.updateHUD();
                await sleep(400); document.getElementById('screen-battle').classList.remove('shake');
                
                attackerEl.style.transform = ''; attackerEl.classList.add('animate-float-center');
                if (defender.hp > 0) document.getElementById(`${defender.spriteId}-container`).innerHTML = getPigSvgHtml(defender.paint, defender.element);

            } else {
                this.log(dmg === 0 ? `BLOQUEADO PELO ESCUDO!` : `BOSS ATACOU! (-${dmg})`);
                AudioManager.playSFX('attack');
                attackerEl.classList.remove('animate-float-center'); attackerEl.style.transition = 'transform 0.3s cubic-bezier(0.5, 0, 0.5, 1)';
                attackerEl.style.transform = 'translateY(30vh) scale(1.2)';
                await sleep(300);

                this.animateHit(defender.spriteId);
                document.getElementById(`${defender.spriteId}-container`).innerHTML = getPigSvgHtml(defender.paint, defender.element, false, true);
                defender.hp -= dmg; attacker.sp = Math.min(100, attacker.sp + 34); this.updateHUD();

                await sleep(400);
                this.triggerPassives(attacker, defender); this.updateHUD(); 
                attackerEl.style.transform = 'translateY(0) scale(1)';
                if (defender.hp > 0) document.getElementById(`${defender.spriteId}-container`).innerHTML = getPigSvgHtml(defender.paint, defender.element);
                await sleep(300);
                attackerEl.style.transition = ''; attackerEl.classList.add('animate-float-center');
            }

            await this.checkDeaths();
            if (this.isMatchOver()) return this.endMatch();
            await sleep(500); 
        }

        for(let p of this.playerTeam) await BattleEngine.processEndOfTurn(p);
        for(let c of this.cpuTeam) await BattleEngine.processEndOfTurn(c);

        await this.checkDeaths();
        if (this.isMatchOver()) return this.endMatch();
        
        this.activeUnitIndex = 0;
        while(this.activeUnitIndex < this.playerTeam.length && this.playerTeam[this.activeUnitIndex].hp <= 0) {
            this.activeUnitIndex++;
        }
        this.log("SEU TURNO!"); 
        this.isPlayerTurn = true; 
        this.highlightUnits();
        this.updateHUD();
        this.startTimer();
    },

    endMatch() {
        this.stopTimer(); 
        AudioManager.stopMusic();
        
        const pAlive = this.playerTeam.some(p => p.hp > 0);
        const cAlive = this.cpuTeam.some(c => c.hp > 0);

        let outcome = 'draw';
        if (pAlive && !cAlive) outcome = 'win';
        else if (!pAlive && cAlive) outcome = 'loss';
        
        if (outcome === 'win') { this.log("VITÓRIA ÉPICA!"); AudioManager.playSFX('win'); }
        else if (outcome === 'loss') { this.log("DERROTA..."); AudioManager.playSFX('lose'); }
        else this.log("EMPATE!");

        setTimeout(() => { this.showResultScreen(outcome); }, 2000);
    },

    showResultScreen(outcome) {
        const modal = document.getElementById('screen-result');
        modal.classList.replace('hidden', 'flex');

        let profitDisplay = '';
        
        if(outcome === 'win') {
            document.getElementById('res-icon').innerText = '🏆';
            document.getElementById('res-title').innerText = 'VITÓRIA!';
            document.getElementById('res-title').className = 'font-arcade text-4xl text-green-500 uppercase tracking-widest drop-shadow-[0_2px_5px_rgba(0,0,0,0.8)]';
            
            const premio = Math.round(state.bet * 1.8);
            const lucro = premio - state.bet;
            addPFC(premio);

            profitDisplay = `+${lucro} PFC`;
            
            document.getElementById('res-finance').innerText = `+${premio} PFC`;
            document.getElementById('res-finance').className = 'font-arcade text-3xl text-green-500 my-1';
            document.getElementById('res-finance-desc').innerText = `Aposta: ${state.bet} | Prêmio: ${premio} (Lucro +${lucro})`;
            
            document.getElementById('res-p1-glow').classList.remove('hidden');
            document.getElementById('res-p2-glow').classList.add('hidden');
        } else if (outcome === 'loss') {
            document.getElementById('res-icon').innerText = '☠️';
            document.getElementById('res-title').innerText = 'DERROTA';
            document.getElementById('res-title').className = 'font-arcade text-4xl text-red-500 uppercase tracking-widest drop-shadow-[0_2px_5px_rgba(0,0,0,0.8)]';
            
            profitDisplay = `-${state.bet} PFC`;
            document.getElementById('res-finance').innerText = `-${state.bet} PFC`;
            document.getElementById('res-finance').className = 'font-arcade text-3xl text-red-500 my-1';
            document.getElementById('res-finance-desc').innerText = 'Aposta perdida.';
            
            document.getElementById('res-p2-glow').classList.remove('hidden');
            document.getElementById('res-p1-glow').classList.add('hidden');
        } else {
            document.getElementById('res-icon').innerText = '🤝';
            document.getElementById('res-title').innerText = 'EMPATE';
            document.getElementById('res-title').className = 'font-arcade text-4xl text-yellow-500 uppercase tracking-widest drop-shadow-[0_2px_5px_rgba(0,0,0,0.8)]';
            
            profitDisplay = `0 PFC`;
            addPFC(state.bet);
            document.getElementById('res-finance').innerText = `${state.bet} PFC`;
            document.getElementById('res-finance').className = 'font-arcade text-3xl text-yellow-500 my-1';
            document.getElementById('res-finance-desc').innerText = 'Aposta devolvida integralmente.';
            
            document.getElementById('res-p1-glow').classList.add('hidden');
            document.getElementById('res-p2-glow').classList.add('hidden');
        }

        matchHistoryData.unshift({
            mode: state.mode,
            outcome: outcome,
            profitDisplay: profitDisplay,
            element: this.playerTeam[0].element,
            time: new Date().toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'})
        });
        
        updateWalletUI();

        document.getElementById('res-arena-icon').innerText = this.currentArena.icon;
        document.getElementById('res-arena-name').innerText = this.currentArena.name;

        document.getElementById('res-p1-svg').innerHTML = getPigSvgHtml(this.playerTeam[0].paint, this.playerTeam[0].element, outcome === 'loss');
        document.getElementById('res-p2-svg').innerHTML = getPigSvgHtml(this.cpuTeam[0].paint, this.cpuTeam[0].element, outcome === 'win');
        document.getElementById('r-p1-base').innerText = this.playerTeam[0].baseStr;
        document.getElementById('r-p2-base').innerText = this.cpuTeam[0].baseStr;
    }
};

export function startMatchmaking() {
    if(state.mode === '3V3' && state.team3v3.length < 3) { Store.showToast("PRECISA DE 3 PORCOS PARA O 3V3!", true); return; }
    if (walletPFC < state.bet) { Store.showToast("SALDO PFC INSUFICIENTE PARA APOSTA!", true); return; }
    
    if(deductPFC(state.bet)) {
        // ok
    } else {
        return; // ja tratado
    }

    document.getElementById('modal-matchmaking').classList.replace('hidden', 'flex');
    document.getElementById('match-radar').classList.remove('hidden');
    document.getElementById('match-found').classList.replace('flex', 'hidden');
    document.getElementById('match-status').innerText = 'Buscando...';
    document.getElementById('match-status').className = 'font-arcade text-2xl text-yellow-500 uppercase tracking-widest mb-2 text-center drop-shadow-lg';
    document.getElementById('match-bet').innerText = state.bet;
    
    const cpuPaints = ['red', 'blue', 'green', 'gold'];
    const cpuLineages = ['fogo', 'terra', 'agua', 'ar'];
    const count = state.mode === '3V3' ? 3 : 1;
    CPU_TEAM_DATA = [];
    
    for(let i=0; i<count; i++) {
        CPU_TEAM_DATA.push({
            paint: cpuPaints[Math.floor(Math.random() * cpuPaints.length)],
            element: cpuLineages[Math.floor(Math.random() * cpuLineages.length)]
        });
    }
    
    setTimeout(() => {
        document.getElementById('match-radar').classList.add('hidden');
        document.getElementById('match-status').innerText = 'OPONENTE ENCONTRADO!';
        document.getElementById('match-status').className = 'font-arcade text-2xl text-green-500 uppercase tracking-widest mb-2 text-center drop-shadow-lg animate-pulse';
        
        let matchHtml = '';
        if(state.mode === '1V1') {
            matchHtml = `
            <div class="flex items-center gap-3">
                <div class="w-14 h-14 bg-[#111726] rounded-full border-2 border-gray-400 flex items-center justify-center shadow-inner overflow-hidden p-1 transform -scale-x-100">${getPigSvgHtml(CPU_TEAM_DATA[0].paint, CPU_TEAM_DATA[0].element)}</div>
                <div><h3 class="font-arcade text-white text-lg tracking-wide">BOSS CPU</h3><span class="text-[10px] text-yellow-500 font-bold uppercase tracking-wider">Elemento: ${CPU_TEAM_DATA[0].element}</span></div>
            </div>`;
        } else {
            matchHtml = `<h3 class="font-arcade text-white text-sm text-center mb-2">EQUIPA INIMIGA</h3><div class="flex justify-center gap-2">`;
            CPU_TEAM_DATA.forEach(c => {
                matchHtml += `<div class="w-10 h-10 bg-[#111726] rounded-full border border-gray-500 shadow-inner overflow-hidden p-1 transform -scale-x-100">${getPigSvgHtml(c.paint, c.element)}</div>`;
            });
            matchHtml += `</div>`;
        }
        
        document.getElementById('match-found-content').innerHTML = matchHtml;
        document.getElementById('match-found').classList.replace('hidden', 'flex');
    }, 1500);
}

export function startArenaSort() {
    document.getElementById('modal-matchmaking').classList.replace('flex', 'hidden');
    const screenSorteio = document.getElementById('screen-sorteio');
    screenSorteio.classList.replace('hidden', 'flex');
    
    const arenas = [
        { id: 'fogo', name: 'FOGO', icon: '🔥', color: 'text-red-500' },
        { id: 'agua', name: 'ÁGUA', icon: '🌊', color: 'text-blue-500' },
        { id: 'terra', name: 'TERRA', icon: '⛰️', color: 'text-green-500' },
        { id: 'ar', name: 'AR', icon: '🌪️', color: 'text-gray-300' }
    ];
    
    let ticks = 0;
    const iconEl = document.getElementById('sorteio-icon');
    const nameEl = document.getElementById('sorteio-name');
    
    const interval = setInterval(() => {
        const random = arenas[Math.floor(Math.random() * arenas.length)];
        iconEl.innerText = random.icon;
        nameEl.innerText = random.name;
        nameEl.className = `font-arcade text-5xl mt-8 uppercase tracking-widest drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)] ${random.color}`;
        iconEl.style.transform = `scale(${1 + Math.random() * 0.2})`;
        if (ticks % 3 === 0) AudioManager.playSFX(random.id);
        ticks++;
        
        if (ticks > 20) {
            clearInterval(interval);
            iconEl.style.transform = 'scale(1.2)';
            const finalArena = arenas[Math.floor(Math.random() * arenas.length)];
            iconEl.innerText = finalArena.icon;
            nameEl.innerText = finalArena.name;
            nameEl.className = `font-arcade text-5xl mt-8 uppercase tracking-widest drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)] ${finalArena.color} animate-pulse`;
            
            setTimeout(() => {
                AudioManager.playSFX('arena-transition');
                screenSorteio.classList.replace('flex', 'hidden');
                document.getElementById('screen-battle').classList.replace('hidden', 'flex');
                BattleEngine.startMatch(finalArena);
            }, 1200);
        }
    }, 100);
}

// Expose
window.BattleEngine = BattleEngine;
window.startMatchmaking = startMatchmaking;
window.startArenaSort = startArenaSort;
