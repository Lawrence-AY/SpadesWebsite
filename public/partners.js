// Shared by Overview and About. Add a public filename to logo when verified.
export const partners = [
  { name: 'Galana Energies Limited', logo: 'galana energies logo.jpeg' },
  { name: 'Rubis Energy Kenya', logo: 'rubis logo.jpeg' },
  { name: 'Fosroc Kenya Limited', logo: 'forsoc logo.jpeg' },
  { name: 'Safety Hub Enterprises', logo: 'safety hub logo.jpeg' },
  { name: 'Sika Kenya Limited', logo: 'sika logo.jpeg' },
  { name: 'Tononoka Rolling Mills', logo: 'tononoka logo.jpeg' },
  { name: 'Elite Tools Limited', logo: 'elite tools logo.jpeg' },
  { name: 'Mapei', logo: 'mapei logo.jpeg' },
  { name: 'Finstar Industrial Systems Limited', logo: 'finstar logo.jpeg' },
  { name: 'Mantrac Kenya Limited', logo: 'mantrac logo.jpeg' },
  { name: 'Zoomlion Heavy Industry Kenya', logo: 'zoomlion logo.jpeg' },
  { name: 'United Engineering Supplies Limited', logo: 'united engineering logo.jpeg' },
  // TACC is the retail arm of Tile & Carpet Centre: https://tacc.co.ke/about-us/
  { name: 'Tiles & Carpet', logo: 'tacc logo.jpeg' },
  // metro logo.jpeg says Metro Plastic; identity is unverified and resolution is low.
  { name: 'Metro Concept East Africa Limited', logo: null },
  { name: 'Wellselect', logo: 'wellselect logo.jpeg' },
  { name: 'Basuba', logo: 'basuba logo.jpeg' },
];

const escapeHTML = (value) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

function partnerCard(partner) {
  const name = escapeHTML(partner.name);
  return `<li class="partner-card"><div class="partner-mark">${partner.logo ? `<img src="/${encodeURIComponent(partner.logo)}" alt="" decoding="async">` : `<span class="partner-fallback" aria-hidden="true">${name}</span>`}</div><span class="partner-name">${name}</span></li>`;
}

export function partnersSection(carousel = false) {
  const cards = partners.map(partnerCard).join('');
  return `<section class="partners-section section-wrap" id="partners" aria-labelledby="partners-heading"><div class="section-top"><div><p class="eyebrow">OUR NETWORK</p><h2 id="partners-heading">Partners &amp; Collaborators</h2></div></div>${carousel ? `<div class="partners-window" tabindex="0" aria-label="Partner logos; focus to pause scrolling"><div class="partners-track"><ul class="partners-group" aria-label="Partners and collaborators">${cards}</ul><ul class="partners-group partners-copy" aria-hidden="true">${cards}</ul></div></div>` : `<ul class="partners-grid" aria-label="Partners and collaborators">${cards}</ul>`}</section>`;
}

export function setupPartners() {
  const section = document.querySelector('.partners-section');
  if (!section) return;
  section.querySelectorAll('.partner-mark img').forEach((image) => {
    const fallback = () => {
      const label = document.createElement('span');
      label.className = 'partner-fallback';
      label.setAttribute('aria-hidden', 'true');
      label.textContent = image.closest('.partner-card').querySelector('.partner-name').textContent;
      image.replaceWith(label);
    };
    image.addEventListener('error', fallback, { once: true });
    if (image.complete && !image.naturalWidth) fallback();
  });

}
