// Inline SVG card art motifs — lightweight, crisp at any size, no external images.
const MOTIFS = {
  major: `<circle cx="40" cy="34" r="15" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M40 7l4.5 13.5L58 25l-13.5 4.5L40 43l-4.5-13.5L22 25l13.5-4.5Z" fill="currentColor" opacity=".9"/><path d="M40 49v12M34 55h12M22 54l6-4M58 54l-6-4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/>`,
  wands: `<path d="M18 55 58 15" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M35 22l10-4M43 30l10-4M27 14l4 8M49 38l8 2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="40" cy="33" r="5" fill="currentColor" opacity=".85"/>`,
  cups: `<path d="M19 18h42c0 15-8.5 24-21 28-12.5-4-21-13-21-28Z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><path d="M40 46v12M27 59h26M17 17h46" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M40 28c-4-5 4-8 0-14-4 6 4 9 0 14Z" fill="currentColor"/>`,
  swords: `<path d="M40 5 49 21v20l-9 11-9-11V21Z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><path d="M27 49h26M40 49v13M35 62h10" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M40 18v22" stroke="currentColor" stroke-width="1.8" opacity=".55"/>`,
  pentacles: `<circle cx="40" cy="34" r="21" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="m40 13 6.4 13 14.2 2.1-10.3 10 2.4 14.2L40 45.6 27.3 52.3l2.4-14.2-10.3-10L33.6 26Z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><circle cx="40" cy="34" r="3.4" fill="currentColor"/>`
};
export function tarotArtSvg(card) {
  const motif = MOTIFS[card.suit] || MOTIFS.major;
  return `<svg class="tarot-art-svg" viewBox="0 0 80 68" width="80" height="68" aria-hidden="true">${motif}</svg>`;
}
export const TAROT_BACK_SVG = `<svg viewBox="0 0 80 120" aria-hidden="true"><rect x="4" y="4" width="72" height="112" rx="8" fill="#1C2A4A" stroke="#E8C56A" stroke-width="2.2"/><rect x="11" y="11" width="58" height="98" rx="5" fill="none" stroke="#E8C56A" stroke-width="1" stroke-dasharray="3 3" opacity=".8"/><circle cx="40" cy="60" r="17" fill="none" stroke="#E8C56A" stroke-width="1.6"/><path d="M40 43l3.6 12.4L56 60l-12.4 4.6L40 78l-3.6-13.4L24 60l12.4-4.6Z" fill="#E8C56A"/><circle cx="40" cy="24" r="2" fill="#E8C56A"/><circle cx="40" cy="96" r="2" fill="#E8C56A"/><circle cx="20" cy="60" r="2" fill="#E8C56A"/><circle cx="60" cy="60" r="2" fill="#E8C56A"/></svg>`;
