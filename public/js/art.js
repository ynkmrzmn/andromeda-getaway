// Drawn stand-ins used until real photos are added.
const palm = (x, y, h, s, c) => {
  const top = y - h, leaf = (dx, dy, b) => `<path d="M${x} ${top}Q${x + dx * .5} ${top + dy - b} ${x + dx} ${top + dy + 14}Q${x + dx * .45} ${top + dy * .4 + 4} ${x} ${top}z" fill="${c}"/>`;
  return `<path d="M${x - 4} ${y}Q${x + 6} ${y - h / 2} ${x} ${top}Q${x + 14} ${y - h / 2} ${x + 6} ${y}z" fill="#6b4d33"/>` +
    [[-1, .25, 30], [1, .25, 30], [-.8, -.18, 34], [.8, -.18, 34], [-.45, -.5, 20], [.5, -.5, 20], [-.75, .6, 18], [.75, .6, 18]].map(([a, b, k]) => leaf(a * s, b * s, k)).join('');
};
const SCENES = [
  // house by the water
  `<rect width="600" height="400" fill="#ecdfc0"/><circle cx="450" cy="120" r="46" fill="#f8eccb"/><path d="M0 210Q120 150 260 190T600 170V400H0z" fill="#b6be9d"/><rect y="238" width="600" height="80" fill="#8fae9b"/><path d="M40 262h70M170 280h50M420 258h90M500 288h50M340 296h60" stroke="#dfe6cf" stroke-width="4" stroke-linecap="round"/><path d="M0 300Q300 268 600 306V400H0z" fill="#e2cda1"/><path d="M200 312V250M250 312V250M330 312V250M390 312V250" stroke="#6b4d33" stroke-width="9"/><rect x="182" y="246" width="228" height="12" fill="#8a6847"/><rect x="200" y="172" width="192" height="76" fill="#f7ecd2"/><rect x="216" y="188" width="52" height="60" fill="#f1c67d"/><rect x="288" y="188" width="86" height="42" fill="#f1c67d"/><path d="M331 188v42" stroke="#8a6847" stroke-width="4"/><path d="M168 178Q240 150 262 96H330Q352 150 424 178z" fill="#8a6847"/><path d="M168 178Q296 166 424 178L418 186Q296 174 174 186z" fill="#5d432c"/><path d="M410 258L470 318H452L398 262z" fill="#a98055"/>${palm(96, 340, 190, 92, '#66754f')}${palm(536, 352, 150, 74, '#7f8c68')}`,
  // cabin in the trees
  `<rect width="600" height="400" fill="#d9ddc2"/><path d="M0 190L110 90L190 160L320 60L450 170L520 110L600 180V400H0z" fill="#b3bd99"/>${[30, 86, 150, 452, 508, 566].map((x, i) => `<path d="M${x} ${120 + i % 3 * 22}l46 180h-92z" fill="${i % 2 ? '#7f8c68' : '#66754f'}"/>`).join('')}<path d="M0 296Q300 262 600 296V400H0z" fill="#8c9873"/><path d="M300 78L420 306H180z" fill="#f4e6c8"/><path d="M300 126L370 306H230z" fill="#f1c67d"/><path d="M300 126V306M248 260H352M264 218H336" stroke="#6b4d33" stroke-width="6"/><path d="M300 56L440 312H414L300 104L186 312H160z" fill="#6b4d33"/><path d="M300 56L440 312H426L300 82z" fill="#8a6847"/><path d="M150 306H450V320H150z" fill="#a98055"/><path d="M262 320H338L380 400H220z" fill="#dcc79c"/><circle cx="478" cy="336" r="16" fill="#f1c67d" opacity=".5"/><path d="M478 318q14 18 0 28q-14-10 0-28z" fill="#e29a4d"/><path d="M458 350l40-8M458 342l40 8" stroke="#5d432c" stroke-width="6" stroke-linecap="round"/>`,
  // courtyard pool house
  `<rect width="600" height="400" fill="#f0dcb6"/><path d="M0 200Q150 140 330 180T600 150V400H0z" fill="#a3a682"/>${palm(500, 260, 170, 84, '#7f8c68')}<rect x="70" y="150" width="330" height="116" fill="#f8efda"/><rect x="330" y="150" width="70" height="116" fill="#e0cfa9"/><rect x="50" y="136" width="372" height="18" fill="#6b4d33"/><rect x="92" y="176" width="150" height="90" fill="#f1c67d"/><path d="M142 176v90M192 176v90" stroke="#8a6847" stroke-width="5"/><rect x="264" y="176" width="48" height="90" fill="#8a6847"/><circle cx="304" cy="224" r="4" fill="#f8efda"/><rect x="346" y="184" width="38" height="38" fill="#f1c67d"/><rect y="266" width="600" height="134" fill="#e2cda1"/><path d="M120 292H520L590 400H60z" fill="#f8efda"/><path d="M134 300H506L566 400H84z" fill="#8fae9b"/><path d="M200 326h60M330 344h90M180 372h80M400 378h70M300 316h40" stroke="#dfe6cf" stroke-width="4" stroke-linecap="round"/><path d="M20 290q-10-60 12-76q2 40 0 76zM44 290q16-46 34-50q-6 34-24 50z" fill="#66754f"/><path d="M10 288h58l-8 40H18z" fill="#a98055"/>`
];
export const art = i => `<svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration, photos to be added">${SCENES[(i || 0) % SCENES.length]}</svg>`;

const I = {
  pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',
  guests: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.5-4 3-6 6.500-6s6 2 6.500 6M16 5a3.300 3.300 0 0 1 0 6.300M18 14.500c2 .8 3.200 2.700 3.500 5.500"/>',
  bed: '<path d="M3 19V6M3 16h18v3M21 16v-3a3 3 0 0 0-3-3h-7v6M7 12.500a1.700 1.700 0 1 0 0-3.400 1.700 1.700 0 0 0 0 3.400z"/>',
  play: '<path d="M8 5.500v13l10.500-6.500z"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>'
};
export const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
export const star = '<svg class="star" viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0-11Q1.500-1.500 11 0Q1.500 1.500 0 11Q-1.500 1.500-11 0Q-1.500-1.500 0-11z"/></svg>';
