// Draws each garment as SVG in any colour. Light comes from the left.
const garment = (() => {
  let n = 0;
  const lum = h => { const v = parseInt(h.slice(1), 16); return ((v >> 16) * .3 + (v >> 8 & 255) * .59 + (v & 255) * .11) / 255; };
  const mirror = s => `<g transform="translate(300 0) scale(-1 1)">${s}</g>`;
  const btn = (x, y, dark) => `<circle cx="${x}" cy="${y}" r="4.2" fill="${dark ? "#4b4b50" : "#2a2523"}"/><path d="M${x - 2.6} ${y - 2.6}a4 4 0 0 1 4-.6" stroke="#fff" stroke-opacity=".6" fill="none"/>`;

  function top(kind, c) {
    const dark = lum(c) < .3, ln = dark ? "rgba(255,255,255,.34)" : "rgba(30,15,5,.42)", id = "g" + n++;
    const H = { crop: 236, dress: 372, coat: 392, vest: 252, shirt: 282 }[kind] || 292, B = kind === "vest" ? 150 : kind === "coat" ? 158 : 178;
    const f = kind === "dress" ? 20 : kind === "coat" ? 12 : 0, db = kind === "double" || kind === "coat", vest = kind === "vest", shirt = kind === "shirt";
    const L = vest
      ? `M124 46L102 58Q112 100 92 134Q107 172 106 192Q100 220 96 ${H}`
      : `M122 46L86 64Q92 110 95 140Q109 174 107 196Q${99 - f / 2} 236 ${93 - f} ${H}`;
    const R = vest ? `L204 ${H}Q200 220 194 192Q193 172 208 134Q188 100 198 58L176 46` : `L${207 + f} ${H}Q${201 + f / 2} 236 193 196Q191 174 205 140Q208 110 214 64L178 46`;
    const mid = vest ? `L138 ${H + 2}L150 ${H + 20}L162 ${H + 2}` : `Q150 ${H + 12} ${207 + f} ${H}`;
    const body = `${L}${mid}${R}${shirt ? "Q150 62 122 46" : `L150 ${B}`}Z`;
    const sl = `M87 63Q69 70 65 112Q57 190 51 264Q63 273 77 268Q88 204 99 148Q97 100 87 63Z`;
    const st = `fill="none" stroke="${ln}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"`;
    const o = [];
    if (!shirt) o.push(`<path d="M121 47Q150 34 179 47L150 ${B + 4}Z" fill="${dark ? "#e9e3d8" : "#fff"}"/><path d="M121 47Q150 34 179 47L176 62Q150 78 124 62Z" fill="#000" opacity=".3"/><path d="M119 48Q150 28 181 48L177 55Q150 41 123 55Z" fill="${c}" stroke="${ln}"/>`);
    if (!vest) {
      const cuff = shirt ? `<path d="M53 244Q66 250 81 246" ${st}/>` : [246, 254, 262].map(y => `<circle cx="74" cy="${y}" r="1.8" fill="${ln}"/>`).join("");
      const s = `<path d="${sl}" fill="${c}"/><path d="M99 148Q88 204 77 268L69 270Q76 190 90 110Z" fill="#000" opacity=".2"/><path d="${sl}M74 104Q66 180 61 250" ${st}/>${cuff}`;
      o.push(s, mirror(s), `<path transform="translate(300 0) scale(-1 1)" d="${sl}" fill="#000" opacity=".14"/>`);
    }
    o.push(`<clipPath id="${id}"><path d="${body}"/></clipPath><path d="${body}" fill="${c}"/><g clip-path="url(#${id})"><path d="M172 40Q186 190 168 420H260V40Z" fill="#000" opacity=".13"/><path d="M80 120Q118 190 98 ${H + 20}H70Z" fill="#000" opacity=".1"/><path d="M112 60Q132 180 116 ${H}L130 ${H}Q142 180 122 60Z" fill="#fff" opacity="${dark ? .09 : .2}"/></g><path d="${body}" ${st}/>`);
    o.push(`<path d="M120 150Q126 190 119 ${Math.min(H - 20, 250)}M180 150Q174 190 181 ${Math.min(H - 20, 250)}" ${st} opacity=".7"/>`);
    if (shirt) {
      const col = `<path d="M124 42L150 64L132 90L114 52Z" fill="${c}" stroke="${ln}" stroke-width="1.4"/>`;
      o.push(`<path d="M124 42Q150 30 176 42Q150 56 124 42Z" fill="#000" opacity=".25"/><path d="M143 72V${H + 5}M157 72V${H + 5}" ${st}/>`, col, mirror(col), [92, 126, 160, 194, 228, 262].map(y => `<circle cx="150" cy="${y}" r="2.6" fill="${dark ? "#8a8a90" : "#8b8276"}"/>`).join(""));
      return o.join("");
    }
    if (!vest) {
      const lap = db ? `M121 45L103 88L88 84L98 110L150 ${B}Q132 112 121 45Z` : `M121 45L105 86L118 91L103 101L150 ${B}Q133 112 121 45Z`;
      const l = `<path d="${lap}" fill="${c}"/><path d="${lap}" fill="#fff" opacity="${dark ? .1 : .16}"/><path d="${lap}M105 86L124 78" ${st}/>`;
      o.push(mirror(l + `<path d="${lap}" fill="#000" opacity=".12"/>`), l);
      const py = kind === "crop" ? 0 : 230;
      if (py) { const p = `<path d="M102 ${py + 4}L132 ${py}V${py + 11}L101 ${py + 15}Z" fill="${c}" stroke="${ln}" stroke-width="1.4"/>`; o.push(p, mirror(p)); }
    }
    const ex = db ? 174 : 152;
    if (!vest) o.push(`<path d="M150 ${B}Q${ex} ${B + 6} ${ex} ${B + 22}V${H + 5}" ${st}/>`); else o.push(`<path d="M150 ${B}V${H + 18}M108 214L130 210M192 214L170 210" ${st}/>`);
    if (kind === "dress") o.push(`<path d="M106 190Q150 200 194 190L195 206Q150 216 105 206Z" fill="${c}" stroke="${ln}" stroke-width="1.4"/><rect x="138" y="191" width="24" height="22" rx="2" fill="none" stroke="#c9a96a" stroke-width="4"/>`);
    else if (db) for (const y of [B + 14, B + 44, ...(kind === "coat" ? [B + 74] : [])]) o.push(btn(132, y, dark), btn(164, y, dark));
    else for (const y of vest ? [158, 178, 198, 218, 238] : kind === "crop" ? [190, 214] : [190, 220]) o.push(btn(150, y, dark));
    return o.join("");
  }

  function bottom(kind, c) {
    const dark = lum(c) < .3, ln = dark ? "rgba(255,255,255,.34)" : "rgba(30,15,5,.42)", id = "g" + n++;
    const st = `fill="none" stroke="${ln}" stroke-width="1.4" stroke-linecap="round"`;
    let d, x;
    if (kind === "pencil" || kind === "midi") {
      d = kind === "pencil" ? "M113 50H187Q210 110 205 170L196 268Q150 276 104 268L95 170Q90 110 113 50Z" : "M113 50H187Q212 140 238 316Q150 338 62 316Q88 140 113 50Z";
      x = kind === "pencil" ? `<path d="M128 66L126 96M172 66L174 96M178 270L176 222" ${st}/>` : `<path d="M126 66Q118 190 104 325M150 66V332M174 66Q182 190 196 325" ${st}/>`;
    } else {
      const [o, i, h] = { straight: [96, 142, 384], wide: [72, 145, 388], slim: [108, 139, 362] }[kind], m = (o + i) / 2;
      d = `M113 50H187Q206 112 ${300 - o} ${h}Q${300 - m} ${h + 6} ${300 - i} ${h}L150 142L${i} ${h}Q${m} ${h + 6} ${o} ${h}Q94 112 113 50Z`;
      x = `<path d="M130 66Q${m + 4} 170 ${m} ${h + 3}M170 66Q${296 - m} 170 ${300 - m} ${h + 3}M150 62V142M113 66L103 104M187 66L197 104" ${st}/>`;
    }
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${c}"/><g clip-path="url(#${id})"><path d="M170 40Q196 200 180 400H260V40Z" fill="#000" opacity=".14"/><path d="M150 142L118 400H150Z" fill="#000" opacity=".2"/><path d="M118 60Q104 200 96 400H112Q116 200 128 60Z" fill="#fff" opacity="${dark ? .08 : .2}"/></g><path d="${d}M111 63Q150 67 189 63" ${st}/>${x}`;
  }

  const figure = (d, c) => (d.bottom ? `<g transform="translate(0 ${d.top ? 142 : 0})">${bottom(d.bottom, c)}</g>` : "") + (d.top ? top(d.top, c) : "");
  const box = d => {
    if (d.top && d.bottom) return [30, 18, 240, { pencil: 412, midi: 480 }[d.bottom] || 526];
    if (d.top) return { dress: [35, 10, 230, 396], coat: [35, 10, 230, 416], crop: [35, 10, 230, 276] }[d.top] || [35, 10, 230, 306];
    return [55, 36, 190, { pencil: 250, midi: 304 }[d.bottom] || 366];
  };
  const svg = (d, c, label = "", view) => `<svg viewBox="${view || box(d).join(" ")}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${figure(d, c)}</svg>`;
  return { svg, figure };
})();
