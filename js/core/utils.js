
export const sleep = ms => new Promise(r => setTimeout(r, ms));

export function togglePaintHelp() {
    const bar = document.getElementById('paint-help-bar');
    if (!bar) return;
    if (bar.classList.contains('hidden')) {
        bar.classList.remove('hidden');
    } else {
        bar.classList.add('hidden');
    }
}

// Expose
window.sleep = sleep;
window.togglePaintHelp = togglePaintHelp;
