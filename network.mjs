// A graph above a contoured surface. Keep the lines in the page so they inherit
// the site palette and stay sharp in the smaller handbook header.
const contours = [
  [0, 359, 175, 453, 235, 163, 456, 260, 686, 360, 735, 67, 1050, 109],
  [0, 380, 184, 436, 245, 238, 445, 284, 716, 348, 765, 132, 1050, 143],
  [0, 402, 190, 407, 265, 275, 460, 332, 748, 412, 812, 198, 1050, 229],
  [0, 427, 195, 382, 245, 325, 488, 403, 752, 485, 803, 208, 1050, 344],
  [0, 449, 237, 339, 265, 427, 498, 470, 710, 510, 814, 293, 1050, 468],
  [0, 486, 239, 354, 294, 550, 521, 533, 755, 516, 820, 408, 1050, 562],
];

function surface() {
  return contours.slice(1).flatMap((end, i) => Array.from({ length: 15 }, (_, j) => {
    const start = contours[i];
    const points = start.map((x, k) => (x + (end[k] - x) * j / 15).toFixed(1));
    const dash = j % 5 ? 'stroke-dasharray=".1 5.1" stroke-width="1.9"' : 'stroke-width=".8"';
    return `<path d="M${points.slice(0, 2)}C${points.slice(2)}" ${dash}/>`;
  })).join("");
}

const nodes = [
  [157, 339, 5], [250, 258, 11], [323, 353, 6], [388, 175, 7],
  [491, 284, 18], [565, 111, 12], [672, 200, 8], [753, 139, 5],
  [760, 333, 14], [628, 395, 9], [462, 462, 5], [855, 235, 7],
  [929, 389, 4], [276, 82, 4], [418, 64, 3], [123, 183, 3],
  [606, 244, 4], [838, 61, 3], [947, 150, 4], [205, 444, 3],
  [718, 482, 4], [350, 276, 3], [544, 358, 4], [843, 417, 3],
];
const edges = [
  [0, 1, 3, 5, 6, 8, 9, 4, 1], [1, 2, 4, 3], [4, 5], [4, 6],
  [4, 8], [6, 7, 11, 8], [2, 10, 9], [0, 2], [6, 9],
];
const fineEdges = [
  [0, 15, 1, 13, 3, 14, 5, 7, 17, 11, 18, 7], [15, 13, 14],
  [0, 19, 2, 21, 3], [19, 10, 22, 4, 16, 5], [1, 21, 4],
  [6, 11, 12, 8, 20, 9, 22, 2], [9, 16, 8, 23, 12], [20, 23], [18, 12],
];

function paths(lines) {
  return lines.map(line => `M${line.map(index => nodes[index].slice(0, 2)).join("L")}`).join("");
}

export function network(compact = false) {
  return `<svg class="network" viewBox="0 0 1050 580" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="current">
        <stop stop-color="var(--wave)" stop-opacity="0"/>
        <stop offset=".28" stop-color="var(--wave)"/>
        <stop offset=".56" stop-color="var(--wave)"/>
        <stop offset=".86" stop-color="var(--tide)"/>
        <stop offset="1" stop-color="var(--tide)" stop-opacity=".45"/>
      </linearGradient>
      <linearGradient id="depth" x2="0" y2="1">
        <stop stop-color="white" stop-opacity=".08"/>
        <stop offset=".48" stop-color="white"/>
        <stop offset="1" stop-color="white" stop-opacity="0"/>
      </linearGradient>
      <mask id="fade"><rect width="1050" height="580" fill="url(#depth)"/></mask>
    </defs>
    <g stroke="url(#current)" fill="none" stroke-linecap="round">
      <g mask="url(#fade)" opacity=".72">${compact ? "" : surface()}</g>
      <path d="${paths(fineEdges)}" stroke-width="1" opacity=".27"/>
      <path d="${paths(edges)}" stroke-width="1.6" opacity=".78"/>
    </g>
    ${nodes.map(([x, y, r]) => `<g transform="translate(${x} ${y})" fill="currentColor" style="color:var(--${x >= 620 ? "tide" : "wave"})">
      ${r >= 8 ? `<circle r="${r * 1.9}" opacity=".11"/><circle r="${r * 1.9}" fill="none" stroke="currentColor" opacity=".35"/>` : ""}
      <circle r="${r}" stroke="var(--surface)" stroke-width="${r >= 8 ? 3 : 1.5}"/>
    </g>`).join("")}
  </svg>`;
}
