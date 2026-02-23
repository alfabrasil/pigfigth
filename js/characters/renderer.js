
import { colorsMap, dataConfig } from '../core/constants.js';

export function getPigSvgHtml(paintId, lineageId, isDead = false, isHurt = false) {
    const c = colorsMap[paintId] || colorsMap['red'];
    let baseTail = dataConfig[lineageId] ? dataConfig[lineageId].baseTail : lineageId;
    let tailHtml = '';
    
    if (baseTail === 'fogo') tailHtml = `<path d="M 60 120 Q 30 90 50 60 Q 40 100 70 110" fill="#f97316" stroke="#c2410c" stroke-width="3"/><path d="M 70 120 Q 50 70 80 50 Q 70 90 85 105" fill="#facc15" stroke="#ca8a04" stroke-width="3"/>`;
    else if (baseTail === 'agua') tailHtml = `<path d="M 70 120 C 30 110 30 60 60 70 C 50 90 80 90 80 110" fill="#38bdf8" stroke="#0284c7" stroke-width="3"/><path d="M 60 110 C 40 90 50 70 70 80" fill="#e0f2fe" opacity="0.6"/>`;
    else if (baseTail === 'terra') tailHtml = `<polygon points="70,120 40,70 60,80 75,50 85,90" fill="#4ade80" stroke="#166534" stroke-width="3"/><polygon points="55,100 45,75 60,85" fill="#22c55e" stroke="#14532d" stroke-width="2"/>`;
    else if (baseTail === 'ar') tailHtml = `<circle cx="50" cy="90" r="20" fill="#cbd5e1" stroke="#94a3b8" stroke-width="3"/><circle cx="65" cy="75" r="15" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="2"/><circle cx="75" cy="95" r="12" fill="#e2e8f0" stroke="#cbd5e1" stroke-width="2"/>`;

    let eyeHtml = '';
    if (isDead) {
        eyeHtml = `<path d="M 133 80 L 143 90 M 143 80 L 133 90" stroke="#000" stroke-width="3" stroke-linecap="round"/>`;
    } else if (isHurt) {
        eyeHtml = `<path d="M 130 82 L 138 88 L 146 82" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/><path d="M 155 108 L 160 102 L 165 108 Z" fill="#000" stroke="#000" stroke-width="2"/>`;
    } else {
        eyeHtml = `<circle cx="138" cy="85" r="5" fill="#fff" stroke="#000" stroke-width="1.5"/><circle cx="140" cy="85" r="2" fill="#000"/><path d="M 128 80 L 145 83" stroke="#000" stroke-width="2" stroke-linecap="round"/>`;
    }

    return `
    <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-2xl">
        ${!isDead ? `<ellipse cx="100" cy="175" rx="50" ry="10" fill="rgba(0,0,0,0.3)"/>` : ''}
        <g>${tailHtml}</g>
        <rect x="75" y="140" width="8" height="25" fill="${c.legs}" stroke="#000" stroke-width="1" rx="4"/>
        <rect x="115" y="140" width="8" height="25" fill="${c.legs}" stroke="#000" stroke-width="1" rx="4"/>
        <ellipse cx="100" cy="115" rx="50" ry="40" fill="${c.body}" stroke="#000" stroke-width="3"/>
        <path d="M 90 115 Q 70 125 75 135 Q 90 140 105 130" fill="${c.arm}" stroke="#000" stroke-width="2"/>
        <rect x="65" y="145" width="8" height="25" fill="${c.legs}" stroke="#000" stroke-width="1" rx="4"/>
        <rect x="125" y="145" width="8" height="25" fill="${c.legs}" stroke="#000" stroke-width="1" rx="4"/>
        <circle cx="135" cy="100" r="30" fill="${c.body}" stroke="#000" stroke-width="3"/>
        <path d="M 120 75 L 110 55 L 135 75 Z" fill="${c.ear}" stroke="#000" stroke-width="2" stroke-linejoin="round"/>
        <ellipse cx="160" cy="105" rx="14" ry="10" fill="${c.snout}" stroke="#000" stroke-width="2"/>
        <circle cx="165" cy="103" r="2.5" fill="#000"/>
        <circle cx="155" cy="103" r="2.5" fill="#000"/>
        ${eyeHtml}
    </svg>`;
}

// Expose
window.getPigSvgHtml = getPigSvgHtml;
