
export const AudioManager = {
    ctx: null,
    isSoundEnabled: true,
    isMusicEnabled: false,
    battleAutoMusicUsed: false,
    bgmOscillators: [],
    bgmInterval: null,
    tempo: 120,
    noteIndex: 0,
    gainNode: null,

    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.gainNode = this.ctx.createGain();
            this.gainNode.connect(this.ctx.destination);
            this.gainNode.gain.value = 0.3; // Master volume
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    },

    toggleSound(enabled) {
        this.isSoundEnabled = enabled;
        // Salvar preferência se desejar (localStorage)
    },

    toggleMusic(enabled) {
        this.isMusicEnabled = enabled;
        if (enabled) {
            this.init();
            this.playMusic();
        } else {
            this.stopMusic();
        }
    },

    // --- Sound Synthesis Helpers ---

    createOscillator(type, freq, duration, typeOsc = 'sine', volume = 0.5) {
        if (!this.ctx || !this.isSoundEnabled) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = typeOsc;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        
        gain.gain.setValueAtTime(volume, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
        
        osc.connect(gain);
        gain.connect(this.gainNode);
        
        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    },

    createNoiseBuffer() {
        if (!this.ctx) return null;
        const bufferSize = this.ctx.sampleRate * 2; // 2 seconds
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        return buffer;
    },

    playNoise(duration, filterType = 'lowpass', filterFreq = 1000, volume = 0.5) {
        if (!this.ctx || !this.isSoundEnabled) return;
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.createNoiseBuffer();
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = filterType;
        filter.frequency.value = filterFreq;
        
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(volume, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + duration);
        
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.gainNode);
        
        noise.start();
        noise.stop(this.ctx.currentTime + duration);
    },

    // --- SFX Presets ---

    playSFX(type) {
        this.init(); // Ensure context is ready
        if (!this.isSoundEnabled) return;

        switch (type) {
            case 'attack':
                // Punchy hit
                this.createOscillator('triangle', 150, 0.1, 'square', 0.3);
                this.playNoise(0.1, 'lowpass', 800, 0.4);
                break;
                
            case 'fogo':
                // Fireball whoosh/explosion
                this.playNoise(0.8, 'lowpass', 500, 0.6);
                this.createOscillator('sawtooth', 100, 0.5, 'sawtooth', 0.2);
                break;
                
            case 'agua':
                // Splashy
                this.playNoise(0.6, 'bandpass', 800, 0.5);
                this.createOscillator('sine', 300, 0.4, 'sine', 0.3);
                break;
                
            case 'terra':
                // Heavy impact/rumble
                this.createOscillator('square', 60, 0.6, 'square', 0.5);
                this.playNoise(0.5, 'lowpass', 200, 0.6);
                break;
                
            case 'ar':
                // Windy woosh
                this.playNoise(0.8, 'highpass', 1000, 0.4);
                break;

            case 'win':
                // Victory Fanfare (Major Arpeggio)
                const now = this.ctx.currentTime;
                [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => { // C Major
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = 'square';
                    osc.frequency.value = freq;
                    gain.gain.setValueAtTime(0.2, now + i * 0.1);
                    gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.1 + 0.4);
                    osc.connect(gain);
                    gain.connect(this.gainNode);
                    osc.start(now + i * 0.1);
                    osc.stop(now + i * 0.1 + 0.4);
                });
                break;

            case 'lose':
                // Sad trombone-ish
                const nowL = this.ctx.currentTime;
                [392.00, 369.99, 349.23, 311.13].forEach((freq, i) => {
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = 'sawtooth';
                    osc.frequency.value = freq;
                    gain.gain.setValueAtTime(0.2, nowL + i * 0.3);
                    gain.gain.linearRampToValueAtTime(0.01, nowL + i * 0.3 + 0.3);
                    osc.connect(gain);
                    gain.connect(this.gainNode);
                    osc.start(nowL + i * 0.3);
                    osc.stop(nowL + i * 0.3 + 0.3);
                });
                break;

            case 'ui-click':
                // Blip curto e agudo para feedback de UI
                this.createOscillator('sine', 800, 0.05, 'sine', 0.1);
                break;
            
            case 'death':
                // Falling/Dying sound (Cartoonish slide down)
                const nowD = this.ctx.currentTime;
                const oscDeath = this.ctx.createOscillator();
                const gainDeath = this.ctx.createGain();
                oscDeath.type = 'sawtooth';
                oscDeath.frequency.setValueAtTime(300, nowD);
                oscDeath.frequency.exponentialRampToValueAtTime(50, nowD + 0.4);
                
                gainDeath.gain.setValueAtTime(0.2, nowD);
                gainDeath.gain.linearRampToValueAtTime(0.01, nowD + 0.4);
                
                oscDeath.connect(gainDeath);
                gainDeath.connect(this.gainNode);
                oscDeath.start(nowD);
                oscDeath.stop(nowD + 0.4);
                break;

            case 'arena-transition':
                const nowT = this.ctx.currentTime;
                const oscT = this.ctx.createOscillator();
                const gainT = this.ctx.createGain();
                oscT.type = 'square';
                oscT.frequency.setValueAtTime(220, nowT);
                oscT.frequency.exponentialRampToValueAtTime(660, nowT + 0.45);
                gainT.gain.setValueAtTime(0.18, nowT);
                gainT.gain.linearRampToValueAtTime(0.01, nowT + 0.45);
                oscT.connect(gainT);
                gainT.connect(this.gainNode);
                oscT.start(nowT);
                oscT.stop(nowT + 0.5);
                break;
        }
    },

    // --- Procedural Music (32-bit style - Suspense Battle Mario Inspired) ---
    
    playMusic() {
        if (!this.isMusicEnabled || this.bgmInterval) return;
        this.init();
        
        // Progression: Dm - Gm - Bb - A7 (Suspense/Battle Loop)
        const sequence = [
            { note: 293.66, type: 'Dm' }, // D4
            { note: 196.00, type: 'Gm' }, // G3
            { note: 233.08, type: 'Bb' }, // Bb3
            { note: 220.00, type: 'A7' }  // A3
        ];
        
        let step = 0;
        const tempo = 110; // BPM (Suave but driving)
        const intervalTime = (60 / tempo) * 1000 / 4; // 16th notes
        
        this.bgmInterval = setInterval(() => {
            if (!this.isMusicEnabled) {
                this.stopMusic();
                return;
            }
            
            const now = this.ctx.currentTime;
            const bar = Math.floor(step / 16);
            const currentChord = sequence[bar % 4];
            const beat = step % 16;
            
            // 1. Bassline (Triangle - Smooth & Deep)
            // Plays on beats 0, 2, 4... (Eighth notes)
            if (beat % 2 === 0) {
                const oscBase = this.ctx.createOscillator();
                const gainBase = this.ctx.createGain();
                oscBase.type = 'triangle'; 
                // Alternating octaves: Root -> Lower Root
                const freq = (beat % 4 === 0) ? currentChord.note / 2 : currentChord.note / 4;
                oscBase.frequency.value = freq;
                
                gainBase.gain.setValueAtTime(0.15, now);
                gainBase.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
                
                oscBase.connect(gainBase);
                gainBase.connect(this.gainNode);
                oscBase.start(now);
                oscBase.stop(now + 0.35);
            }
            
            // 2. Pad / Chords (Sine - Atmospheric Layer)
            // Plays at start of bar
            if (beat === 0) {
                // Root + Minor 3rd + 5th
                [1, 1.2, 1.5].forEach((ratio, i) => {
                    const oscPad = this.ctx.createOscillator();
                    const gainPad = this.ctx.createGain();
                    oscPad.type = 'sine';
                    oscPad.frequency.value = (currentChord.note / 2) * ratio; // Lower octave chord
                    
                    gainPad.gain.setValueAtTime(0.02, now);
                    gainPad.gain.linearRampToValueAtTime(0.06, now + 0.5); // Swell
                    gainPad.gain.linearRampToValueAtTime(0.01, now + 2.0); // Fade out slowly
                    
                    oscPad.connect(gainPad);
                    gainPad.connect(this.gainNode);
                    oscPad.start(now);
                    oscPad.stop(now + 2.5);
                });
            }
            
            // 3. Melody / Arpeggio (Square with Low Pass - "32-bit" Flute/Lead)
            // Syncopated pattern
            if ([0, 3, 6, 8, 11, 14].includes(beat)) {
                const oscMelody = this.ctx.createOscillator();
                const gainMelody = this.ctx.createGain();
                
                // Use square but could be filtered if we had a filter node ready, 
                // but raw triangle/sine is safer for "suave". Let's use Triangle for flute-like.
                oscMelody.type = 'triangle';
                
                // Arpeggio notes: Root -> 3rd -> 5th -> Octave
                const offsets = [1, 1.2, 1.5, 2];
                const noteRatio = offsets[Math.floor(step % 4)]; 
                
                oscMelody.frequency.value = currentChord.note * 2 * noteRatio; // High octave
                
                gainMelody.gain.setValueAtTime(0.05, now);
                gainMelody.gain.exponentialRampToValueAtTime(0.001, now + 0.1); // Short pluck
                
                oscMelody.connect(gainMelody);
                gainMelody.connect(this.gainNode);
                oscMelody.start(now);
                oscMelody.stop(now + 0.15);
            }
            
            step++;
        }, intervalTime);
    },

    stopMusic() {
        if (this.bgmInterval) {
            clearInterval(this.bgmInterval);
            this.bgmInterval = null;
        }
    }
};

window.AudioManager = AudioManager;
