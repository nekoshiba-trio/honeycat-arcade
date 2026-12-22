/**
 * Honeycat Arcade — Drive Ahead synthesized sound effects
 */
window.MiniArcadeDriveAheadModules =
    window.MiniArcadeDriveAheadModules || {};

window.MiniArcadeDriveAheadModules.Sfx = {
    create() {
        let context = null;
        let muted = false;
        let destroyed = false;
        const cleanupTimers = new Set();

        function sharedPreferences() {
            const audio = window.MiniArcadeAudio;
            let sharedMuted = false;
            let volume = 1;
            try {
                if (audio && typeof audio.isMuted === "function") {
                    sharedMuted = Boolean(audio.isMuted());
                }
                if (audio && typeof audio.getVolume === "function") {
                    const value = Number(audio.getVolume());
                    if (Number.isFinite(value)) volume = Math.max(0, Math.min(1, value));
                }
            } catch (error) {
                return { muted: false, volume: 1 };
            }
            return { muted: sharedMuted, volume };
        }

        function getContext() {
            if (destroyed) return null;
            if (context && context.state !== "closed") return context;
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (typeof AudioContextClass !== "function") return null;
            try {
                context = new AudioContextClass();
                return context;
            } catch (error) {
                context = null;
                return null;
            }
        }

        function tone(audioContext, config, master) {
            const now = audioContext.currentTime + (config.delay || 0);
            const duration = Math.max(0.025, config.duration);
            try {
                const oscillator = audioContext.createOscillator();
                const gain = audioContext.createGain();
                oscillator.type = config.type || "sine";
                oscillator.frequency.setValueAtTime(config.frequency, now);
                if (config.endFrequency) {
                    oscillator.frequency.exponentialRampToValueAtTime(
                        Math.max(1, config.endFrequency), now + duration
                    );
                }
                gain.gain.setValueAtTime(0.0001, now);
                gain.gain.linearRampToValueAtTime(config.gain || 0.12, now + 0.008);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
                oscillator.connect(gain);
                gain.connect(master);
                oscillator.onended = () => {
                    try { oscillator.disconnect(); gain.disconnect(); } catch (error) {}
                };
                oscillator.start(now);
                oscillator.stop(now + duration + 0.02);
            } catch (error) {
                // Unsupported or interrupted Web Audio implementations safely no-op.
            }
        }

        function noise(audioContext, master, duration, volume) {
            try {
                const length = Math.max(1, Math.floor(audioContext.sampleRate * duration));
                const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
                const data = buffer.getChannelData(0);
                for (let i = 0; i < length; i += 1) {
                    data[i] = (Math.random() * 2 - 1) * (1 - i / length);
                }
                const source = audioContext.createBufferSource();
                const filter = audioContext.createBiquadFilter();
                const gain = audioContext.createGain();
                source.buffer = buffer;
                filter.type = "lowpass";
                filter.frequency.value = 1200;
                gain.gain.setValueAtTime(volume, audioContext.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);
                source.connect(filter);
                filter.connect(gain);
                gain.connect(master);
                source.onended = () => {
                    try { source.disconnect(); filter.disconnect(); gain.disconnect(); } catch (error) {}
                };
                source.start();
                source.stop(audioContext.currentTime + duration + 0.02);
            } catch (error) {}
        }

        function play(name) {
            if (destroyed || muted) return;
            if (!["metal", "nitro", "explosion", "alert"].includes(name)) return;
            const preferences = sharedPreferences();
            if (preferences.muted || preferences.volume <= 0) return;
            const audioContext = getContext();
            if (!audioContext) return;
            if (audioContext.state === "suspended" && typeof audioContext.resume === "function") {
                try {
                    const resumed = audioContext.resume();
                    if (resumed && typeof resumed.catch === "function") resumed.catch(() => {});
                } catch (error) {}
            }
            const master = audioContext.createGain();
            master.gain.value = preferences.volume;
            master.connect(audioContext.destination);
            const effects = {
                metal: () => {
                    tone(audioContext, { type: "triangle", frequency: 880, endFrequency: 260, duration: 0.18, gain: 0.18 }, master);
                    tone(audioContext, { type: "sine", frequency: 1460, endFrequency: 620, duration: 0.09, delay: 0.015, gain: 0.08 }, master);
                },
                nitro: () => {
                    tone(audioContext, { type: "sawtooth", frequency: 145, endFrequency: 490, duration: 0.32, gain: 0.1 }, master);
                    tone(audioContext, { type: "triangle", frequency: 80, endFrequency: 220, duration: 0.28, gain: 0.08 }, master);
                },
                explosion: () => {
                    noise(audioContext, master, 0.38, 0.22);
                    tone(audioContext, { type: "sawtooth", frequency: 115, endFrequency: 38, duration: 0.42, gain: 0.18 }, master);
                },
                alert: () => {
                    tone(audioContext, { type: "square", frequency: 740, duration: 0.1, gain: 0.07 }, master);
                    tone(audioContext, { type: "square", frequency: 520, duration: 0.12, delay: 0.13, gain: 0.07 }, master);
                }
            };
            if (effects[name]) effects[name]();
            const cleanupDelay = name === "explosion" ? 600 : 500;
            const timer = window.setTimeout(() => {
                cleanupTimers.delete(timer);
                try { master.disconnect(); } catch (error) {}
            }, cleanupDelay);
            cleanupTimers.add(timer);
        }

        function destroy() {
            if (destroyed) return;
            destroyed = true;
            cleanupTimers.forEach(timer => window.clearTimeout(timer));
            cleanupTimers.clear();
            if (context && context.state !== "closed" && typeof context.close === "function") {
                try {
                    const closed = context.close();
                    if (closed && typeof closed.catch === "function") closed.catch(() => {});
                } catch (error) {}
            }
            context = null;
        }

        return {
            play,
            destroy,
            setMuted(value) {
                muted = Boolean(value);
            }
        };
    }
};
