/* Diagramas de conexión: equipo bajo prueba e instrumento con sus cables.
   Rojo L línea, negro E tierra, azul G guarda. Micro-ohmímetro: rojo I+ V+, negro V− I−. */
(function (G) {
  'use strict';
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  let uid = 0;
  const ROJO = '#E53935', VERDE = '#2EA44F', AZUL = '#1E6FD9', NEGRO = '#16191D', BORDE_N = '#AEB6BE';
  function calcular(p) {
    let _br = null;
    
    
    const tipo = p.tipo || 'trafo', modo = p.modo || 'mego';
    const polo = p.polo || 'A', abierto = !!p.abierto;
    const rects = [], sheds = [], paths = [], dots = [], texts = [], cables = [];
    const R = (x, y, w, h, fill, rx, op, stroke) => rects.push({ x: x, y: y, w: w, h: h, fill: fill, rx: rx || 0, op: op == null ? 1 : op, stroke: stroke || 'none' });
    const T = (x, y, t, s, fill, a, fw) => texts.push({ x: x, y: y, t: t, s: s || 9, fill: fill || '#A3B0BE', a: a || 'middle', fw: fw || 600 });
    const P = (d, c, w, op) => paths.push({ d: d, c: c, w: w || 2, op: op == null ? 1 : op });
    const D = (x, y, r, fill, stroke, sw, op) => dots.push({ x: x, y: y, r: r, fill: fill, stroke: stroke || 'none', sw: sw || 0, op: op == null ? 1 : op });
    const col = (cx, yTop, yBot, rx, op) => { R(cx - rx * 0.35, yTop, rx * 0.7, yBot - yTop, 'url(#dgPorc)', 2, op); for (let y = yTop + 4; y < yBot - 2; y += 8) sheds.push({ cx: cx, cy: y, rx: rx, ry: 2.6, op: op == null ? 1 : op }); };
    const lug = (x, y, op) => D(x, y, 3.4, 'url(#dgMetal)', '#2B3036', 1, op);
    const A = {};
    // Instrumento: vista de frente
    const esMicro = modo === 'micro';
    const TY = esMicro ? 56 : 44;
    if (esMicro) {
      // Micro-ohmímetro: maletín negro abierto
      R(8, 4, 112, 26, '#2B3036', 9, 1, '#0E1115');
      for (let i = 0; i < 5; i++) R(18 + i * 20, 9, 12, 14, '#353B42', 3);
      R(12, 27, 104, 5, '#14181C', 2);
      R(4, 30, 120, 194, '#1C1F23', 12, 1, '#0B0E11');
      [[4, 30], [110, 30], [4, 210], [110, 210]].forEach((c) => R(c[0], c[1], 14, 14, '#E8590C', 5, 1, '#00000055'));
      R(0, 96, 6, 26, '#14181C', 2); R(122, 96, 6, 26, '#14181C', 2);
      R(13, 38, 102, 178, '#16191D', 7, 1, '#2A2F35');
      [['I+', 26, ROJO, 8.5], ['V+', 50, ROJO, 5.5], ['V−', 78, NEGRO, 5.5], ['I−', 102, NEGRO, 8.5]].forEach((tm) => {
        const ring = tm[2] === NEGRO ? '#2A2E33' : tm[2];
        D(tm[1], TY, tm[3] + 3, '#0B0D10', '#3A4047', 1);
        D(tm[1], TY, tm[3], ring, tm[2] === NEGRO ? BORDE_N : '#00000088', 1.4);
        D(tm[1], TY, tm[3] * 0.38, '#0B0D10');
        T(tm[1], TY - tm[3] - 6, tm[0], 8.5, tm[2] === NEGRO ? '#EEF3F8' : tm[2], 'middle', 700);
      });
      R(20, 76, 88, 38, '#9CC1D6', 3, 1, '#0B0E11');
      T(64, 96, '38,8 µΩ', 13, '#0E2433', 'middle', 700); T(64, 108, 'I = 100 A', 7.5, '#0E2433', 'middle', 600);
      for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) R(20 + c * 16, 124 + r * 15, 12, 10, '#2C3238', 2, 1, '#0B0E11');
      D(88, 136, 13, '#2C3238', '#0B0E11', 1.2); D(88, 136, 9, '#3A4148'); P('M88 128 V133', '#C9D0D6', 1.6);
      R(20, 160, 40, 20, '#2F9E44', 6, 1, '#0B0E11'); T(40, 174, 'START', 7.5, '#FFFFFF', 'middle', 700);
      D(94, 172, 12, '#F2C811', '#0B0E11', 1); D(94, 172, 8.5, '#D62828', '#7A1010', 1);
      T(64, 204, 'Micro-ohmímetro', 8.5, '#C9D0D6');
    } else {
      // Megóhmetro 5 kV: panel gris claro en maletín oscuro, como el de la foto
      R(24, 6, 18, 16, '#4A5056', 3, 1, '#1A1D20'); R(86, 6, 18, 16, '#4A5056', 3, 1, '#1A1D20');
      R(28, 3, 10, 6, '#B9C0C6', 2); R(90, 3, 10, 6, '#B9C0C6', 2);
      R(2, 16, 124, 210, '#30353A', 14, 1, '#15181B');
      R(7, 21, 114, 200, '#3E444A', 11, 1, '#24282C');
      R(30, 218, 68, 7, '#24282C', 3);
      R(12, 26, 104, 190, '#D8DBDD', 10, 1, '#A4AAAF');
      // Bornes: rojo +, guarda azul, negro −
      R(16, 32, 28, 26, '#D63A33', 5, 1, '#8E1F1B');
      R(50, 32, 28, 26, AZUL, 5, 1, '#0E3F80');
      R(84, 32, 28, 26, '#2A2E33', 5, 1, '#111316');
      [[30, '+'], [64, ''], [98, '−']].forEach((t) => {
        D(t[0], TY, 7.6, '#3A0F0D', '#1A1D20', 1);
        D(t[0], TY, 5.8, '#7A2420', 'none', 0);
        D(t[0], TY, 2.6, '#0B0D10');
      });
      D(64, TY, 5.8, '#0B2A57'); D(30, TY, 5.8, '#7A2420'); D(98, TY, 5.8, '#15181B');
      D(30, TY, 2.6, '#0B0D10'); D(64, TY, 2.6, '#0B0D10'); D(98, TY, 2.6, '#0B0D10');
      T(64, 37.5, 'GUARD', 5, '#FFFFFF', 'middle', 700);
      T(19, 56, '+', 8, '#FFFFFF', 'start', 700); T(110, 56, '−', 9, '#FFFFFF', 'end', 700);
      const tri = (x, y) => { P('M' + x + ' ' + (y - 5) + ' L' + (x + 5) + ' ' + (y + 4) + ' L' + (x - 5) + ' ' + (y + 4) + ' Z', '#6E757B', 1); T(x, y + 3, '!', 5.5, '#6E757B', 'middle', 700); };
      tri(22, 68); tri(106, 68);
      // Zona gris oscura con pantalla y mandos
      R(16, 76, 96, 132, '#4B5158', 9, 1, '#2E3338');
      R(13, 96, 5, 22, '#25292E', 1.5);
      R(20, 81, 64, 48, '#2E3338', 4);
      R(22, 83, 60, 44, '#B4C0A2', 2.5, 1, '#5C6652');
      P('M25 88 H79', '#33402A', 0.8);
      for (let i = 0; i <= 9; i++) P('M' + (25 + i * 6) + ' 86 V' + (i % 3 === 0 ? 90 : 88.5), '#33402A', 0.8);
      R(25, 91, 38, 2.4, '#2A3522', 0.6);
      T(28, 100, 'IR', 5, '#2A3522', 'start', 700);
      T(78, 100, '5105 V', 6, '#2A3522', 'end', 700);
      T(56, 116, '10', 17, '#1E2818', 'middle', 700); T(70, 116, 'TΩ', 7, '#1E2818', 'start', 700);
      T(26, 124, '1:00', 6, '#2A3522', 'start', 700);
      // Cruceta de navegación
      D(98, 102, 11, '#2C3136', '#1B1E22', 1); D(98, 102, 4.4, '#3B4147', '#1B1E22', 0.8);
      T(98, 103.8, 'OK', 4, '#C9D0D6', 'middle', 700);
      [[98, 96, '▲'], [98, 111, '▼'], [91, 104, '◀'], [105, 104, '▶']].forEach((q) => T(q[0], q[1], q[2], 4.5, '#AEB6BE', 'middle', 700));
      // LED y botón TEST
      D(88, 122, 3.2, '#3B4147', '#1B1E22', 0.8); D(104, 122, 1.8, '#E53935', '#7A1010', 0.6);
      D(98, 140, 10, '#D62828', '#7A1010', 1.4); D(98, 138, 6, '#E5484D', 'none', 0, 0.5);
      T(98, 142.5, 'TEST', 5.5, '#FFFFFF', 'middle', 700);
      // Perilla pequeña
      D(30, 182, 9, '#1E2226', '#0E1012', 1); D(30, 182, 6, '#2C3136'); D(25.5, 177.5, 1.6, '#C9D0D6');
      // Selector de tensión con rangos en rojo
      const cx = 64, cy = 177, rr = 17;
      const arco = (a0, a1, r) => { const p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)], p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)]; return 'M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' A' + r + ' ' + r + ' 0 0 1 ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1); };
      const rad = (g) => g * Math.PI / 180;
      P(arco(rad(-118), rad(-72), rr), '#2E3338', 6);
      P(arco(rad(-70), rad(66), rr), '#C62828', 6);
      [['V', -100], ['250V', -55], ['500V', -26], ['1kV', 4], ['2.5kV', 32], ['5kV', 58]].forEach((k, i) => {
        const a = rad(k[1]);
        P('M' + (cx + (rr - 3) * Math.cos(a)).toFixed(1) + ' ' + (cy + (rr - 3) * Math.sin(a)).toFixed(1) + ' L' + (cx + (rr + 3) * Math.cos(a)).toFixed(1) + ' ' + (cy + (rr + 3) * Math.sin(a)).toFixed(1), '#F4D6D6', 0.6);
        T(cx + (rr + 9.5) * Math.cos(a), cy + (rr + 9.5) * Math.sin(a) + 1.8, k[0], 4.4, '#22262A', 'middle', 700);
      });
      D(cx, cy, 12, '#1E2226', '#0E1012', 1.2); D(cx, cy, 8.5, '#2C3136');
      D(cx + 6 * Math.cos(rad(58)), cy + 6 * Math.sin(rad(58)), 1.8, '#E6E9EC');
      T(64, 214, 'Megóhmetro 5 kV', 7.5, '#2E3338', 'middle', 700);
    }
    // Equipo
    const polos = [['A', 192, '1', '2'], ['B', 254, '3', '4'], ['C', 316, '5', '6']];
    const usaPolo = (L) => { const k = [p.l, p.e, p.g].filter((x) => x); return esMicro ? L === polo : (k.some((x) => /^(in|out)[ABC]$/.test(x)) ? k.some((x) => x.slice(-1) === L && /^(in|out)/.test(x)) : true); };
    const pad = (x, y, op, txt) => { R(x - 5, y - 6, 10, 12, 'url(#dgMetal)', 2, op, '#2B3036'); if (txt) T(x, y + 15, txt, 7, '#9AA3AB', 'middle', 700); };
    const px = { A: 196, B: 250, C: 304 };
    const planBase = () => {
      R(158, 58, 178, 154, '#1A2027', 8, 1, '#3A434D');
      [[166, 66], [328, 66], [166, 204], [328, 204]].forEach((c) => D(c[0], c[1], 2.6, '#0B0E11', '#4A535D', 1));
      T(334, 52, 'Vista de planta', 8, '#7F8C9A', 'end', 600);
    };
    const padP = (x, y, op, num) => { D(x, y, 7, 'url(#dgMetal)', '#2B3036', 1, op); D(x, y, 2.4, '#5B636B', 'none', 0, op); if (num) T(x + 12, y + 3, num, 8, '#C9D0D6', 'start', 700); };
    if (tipo === 'interruptor') {
      planBase();
      polos.forEach((pl) => {
        const L = pl[0], x = px[L], act = usaPolo(L), op = act ? 1 : 0.35;
        if (act) R(x - 24, 64, 48, 140, '#45D7F2', 10, 0.08, '#45D7F2');
        T(x, 76, 'Polo ' + L, 9, act ? '#EEF3F8' : '#7F8C9A', 'middle', 700);
        P('M' + x + ' 90 L' + x + ' 170', '#D08A45', 7, op);
        D(x, 130, 19, 'url(#dgPorc)', '#3E1C0C', 0.8, op); D(x, 130, 14, '#7A4226', 'none', 0, op); D(x, 130, 9, 'url(#dgMetal)', '#2B3036', 1, op);
        padP(x, 90, op, pl[2]); padP(x, 170, op, pl[3]);
        A['in' + L] = [x, 90]; A['out' + L] = [x, 170];
      });
      lug(172, 200); A.gnd = [172, 200];
      T(184, 231, 'Bornes 1·3·5 entrada · 2·4·6 salida', 8, '#7F8C9A', 'start', 500);
    } else if (tipo === 'seccionador') {
      planBase();
      polos.forEach((pl) => {
        const L = pl[0], x = px[L], act = usaPolo(L), op = act ? 1 : 0.35;
        if (act) R(x - 24, 64, 48, 140, '#45D7F2', 10, 0.08, '#45D7F2');
        T(x, 76, 'Polo ' + L, 9, act ? '#EEF3F8' : '#7F8C9A', 'middle', 700);
        if (abierto) P('M' + x + ' 164 L' + (x + 20) + ' 112', '#D08A45', 5, op);
        else P('M' + x + ' 98 L' + x + ' 164', '#D08A45', 5, op);
        [98, 164].forEach((yy) => { D(x, yy, 13, 'url(#dgPorc)', '#3E1C0C', 0.8, op); D(x, yy, 9.5, '#7A4226', 'none', 0, op); });
        padP(x, 98, op, pl[2]); padP(x, 164, op, pl[3]);
        A['in' + L] = [x, 98]; A['out' + L] = [x, 164];
      });
      lug(172, 200); A.gnd = [172, 200];
      T(184, 231, 'Bornes 1·3·5 entrada · 2·4·6 salida', 8, '#7F8C9A', 'start', 500);
    } else if (tipo === 'trafo') {
      R(166, 112, 128, 84, 'url(#dgMetal)', 6, 1, '#4A535D');
      for (let i = 0; i < 6; i++) R(298 + i * 6, 120, 4, 70, 'url(#dgMetalV)', 1);
      R(176, 196, 108, 10, '#4A535D', 2);
      R(232, 150, 40, 24, '#E6E9EC', 2); P('M237 158 H267 M237 164 H262 M237 170 H258', '#7F8C9A', 1);
      [190, 216, 242].forEach((x) => { col(x, 56, 112, 10); lug(x, 52); });
      [266, 282].forEach((x) => { col(x, 88, 112, 7); lug(x, 85); });
      T(178, 60, 'AT', 10, '#C9D0D6', 'end', 700); T(290, 92, 'BT', 10, '#C9D0D6', 'start', 700);
      A.hv = [216, 46]; A.lv = [274, 80]; lug(172, 190); A.gnd = [172, 190];
      _br = { hv: 'M190 52 L242 52', lv: 'M266 85 L282 85' };
    } else if (tipo === 'tp' || tipo === 'tc') {
      R(204, 172, 82, 24, 'url(#dgMetalV)', 4, 1, '#4A535D');
      col(245, 82, 172, 16);
      if (tipo === 'tp') { R(231, 66, 28, 16, 'url(#dgMetalV)', 5, 1, '#4A535D'); lug(245, 60); A.prim = [245, 58]; T(262, 62, 'Primario', 9, '#C9D0D6', 'start'); }
      else {
        R(214, 48, 62, 32, 'url(#dgMetalV)', 15, 1, '#4A535D');
        R(205, 58, 10, 10, 'url(#dgMetal)', 2); R(275, 58, 10, 10, 'url(#dgMetal)', 2);
        T(210, 52, 'P1', 8.5, '#C9D0D6'); T(280, 52, 'P2', 8.5, '#C9D0D6');
        A.prim = [245, 40]; _br = { prim: 'M210 63 C210 36 280 36 280 63' };
      }
      R(268, 176, 38, 18, '#2E343B', 3, 1, '#5B636B');
      [276, 288, 300].forEach((x, i) => { lug(x, 185); A['sec' + (i + 1)] = [x, 185]; });
      A.sec = A.sec1; T(287, 208, tipo === 'tc' ? 'Secundarios' : 'Secundario', 8, '#7F8C9A');
      if (tipo === 'tp') _br = { sec: 'M276 185 L300 185' };
      lug(208, 194); A.gnd = [208, 194];
    }
    // Tierra
    const g = A.gnd || [320, 206];
    P('M' + g[0] + ' ' + g[1] + ' V216', '#5B4A2E', 2);
    P('M' + (g[0] - 7) + ' 222 H' + (g[0] + 7) + ' M' + (g[0] - 4.5) + ' 225.5 H' + (g[0] + 4.5) + ' M' + (g[0] - 2) + ' 229 H' + (g[0] + 2), '#8B939C', 1.4);
    // Cables
    const usados = [];
    const cable = (tX, key, color, w, dx, dy) => {
      const a = A[key]; if (!a) return;
      const ax = a[0] + (dx || 0), ay = a[1] + (dy || 0);
      const c2y = ay < 150 ? ay - 40 : ay + 26;
      const d = 'M' + tX + ' ' + TY + ' C' + tX + ' ' + (TY - (esMicro ? 46 : 40)) + ' ' + (ax - 16) + ' ' + c2y + ' ' + ax + ' ' + ay;
      const negro = color === NEGRO;
      cables.push({ d: d, col: color, w: w, edge: negro ? BORDE_N : '#05080C', we: w + 2.4, cx: ax - 5, cy: ay - 3.5 });
      usados.push(key);
    };
    let leyenda;
    const sw = (c) => 'width:22px;height:6px;border-radius:3px;background:' + c + ';' + (c === NEGRO ? 'box-shadow:0 0 0 1px ' + BORDE_N : '');
    if (esMicro) {
      cable(26, 'in' + polo, ROJO, 3.6, -2, -3);
      cable(50, 'in' + polo, ROJO, 2, 3, 4);
      cable(78, 'out' + polo, NEGRO, 2, -3, 4);
      cable(102, 'out' + polo, NEGRO, 3.6, 2, -3);
      leyenda = [{ sw: sw(ROJO), t: 'Rojo · I+ y V+ a la entrada' }, { sw: sw(NEGRO), t: 'Negro · V− e I− a la salida' }];
    } else {
      if (p.l) cable(30, p.l, ROJO, 3.4);
      if (p.g) cable(64, p.g, AZUL, 3);
      if (p.e) cable(98, p.e, NEGRO, 3.4, 0, p.e === p.l ? 6 : 0);
      leyenda = [{ sw: sw(ROJO), t: 'Rojo · L línea' }, { sw: sw(AZUL), t: p.g ? 'Azul · G guarda' : 'Azul · G guarda sin usar' }, { sw: sw(NEGRO), t: 'Negro · E tierra' }];
    }
    const br = _br || {}; _br = null;
    Object.keys(br).forEach((k) => { if (usados.indexOf(k) >= 0 || (k === 'sec' && usados.some((u) => u.indexOf('sec') === 0))) P(br[k], '#D08A45', 2.8); });
    const aria = esMicro
      ? 'Micro-ohmímetro conectado al polo ' + polo + ': cables rojos I+ y V+ a la entrada, cables negros V− e I− a la salida.'
      : 'Megóhmetro: cable rojo L a ' + (p.lTxt || p.l || '—') + ', cable negro E a ' + (p.eTxt || p.e || '—') + (p.g ? ', cable azul G a ' + (p.gTxt || p.g) : ', guarda sin usar') + '.';
    return { rects: rects, sheds: sheds, paths: paths, dots: dots, texts: texts, cables: cables, leyenda: leyenda, aria: aria };
  }
  function svg(props) {
    const v = calcular(props); const u = 'd' + (++uid);
    const defs = DEFS.replace(/id="dg/g, 'id="' + u).replace(/url\(#dg/g, 'url(#' + u);
    const fx = (x) => String(x).replace(/url\(#dg/g, 'url(#' + u);
    let o = '<svg viewBox="0 0 340 236" width="100%" role="img" aria-label="' + esc(v.aria) + '" style="display:block;border-radius:14px;background:#0B1016">' + defs;
    o += '<path d="M150 216 H336" stroke="#5B4A2E" stroke-width="3" stroke-linecap="round"/>';
    v.rects.forEach((r) => { o += '<rect x="' + r.x + '" y="' + r.y + '" width="' + r.w + '" height="' + r.h + '" rx="' + r.rx + '" fill="' + fx(r.fill) + '" stroke="' + r.stroke + '" stroke-width="1" opacity="' + r.op + '"/>'; });
    v.sheds.forEach((e) => { o += '<ellipse cx="' + e.cx + '" cy="' + e.cy + '" rx="' + e.rx + '" ry="' + e.ry + '" fill="url(#' + u + 'Porc)" stroke="#3E1C0C" stroke-width="0.6" opacity="' + e.op + '"/>'; });
    v.paths.forEach((q) => { o += '<path d="' + q.d + '" fill="none" stroke="' + fx(q.c) + '" stroke-width="' + q.w + '" stroke-linecap="round" stroke-linejoin="round" opacity="' + q.op + '"/>'; });
    v.dots.forEach((d) => { o += '<circle cx="' + d.x + '" cy="' + d.y + '" r="' + d.r + '" fill="' + fx(d.fill) + '" stroke="' + d.stroke + '" stroke-width="' + d.sw + '" opacity="' + d.op + '"/>'; });
    v.cables.forEach((c) => { o += '<g><path d="' + c.d + '" fill="none" stroke="' + c.edge + '" stroke-width="' + c.we + '" stroke-linecap="round"/><path d="' + c.d + '" fill="none" stroke="' + c.col + '" stroke-width="' + c.w + '" stroke-linecap="round"/><rect x="' + c.cx + '" y="' + c.cy + '" width="10" height="7" rx="2" fill="' + c.col + '" stroke="' + c.edge + '" stroke-width="1.2"/></g>'; });
    v.texts.forEach((t) => { o += '<text x="' + t.x + '" y="' + t.y + '" text-anchor="' + t.a + '" font-size="' + t.s + '" font-weight="' + t.fw + '" fill="' + t.fill + '" font-family="Inter,system-ui,sans-serif">' + esc(t.t) + '</text>'; });
    o += '</svg>';
    return { svg: o, leyenda: v.leyenda, aria: v.aria };
  }
  const DEFS = '<defs>\n<linearGradient id="dgMetal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6E7780"></stop><stop offset="0.45" stop-color="#C9D0D6"></stop><stop offset="1" stop-color="#7B848C"></stop></linearGradient>\n<linearGradient id="dgMetalV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B9C1C8"></stop><stop offset="1" stop-color="#6E7780"></stop></linearGradient>\n<linearGradient id="dgPorc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5E2E17"></stop><stop offset="0.45" stop-color="#B0683F"></stop><stop offset="1" stop-color="#6A351B"></stop></linearGradient>\n<linearGradient id="dgCase" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A414A"></stop><stop offset="1" stop-color="#20252B"></stop></linearGradient>\n<linearGradient id="dgCopper" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9C5B22"></stop><stop offset="0.5" stop-color="#E6A75E"></stop><stop offset="1" stop-color="#9C5B22"></stop></linearGradient>\n</defs>';
  G.Diagrama = { svg: svg };
})(window);
