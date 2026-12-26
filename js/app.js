/* App de pruebas eléctricas: pantallas, captura de datos y navegación. */
(function () {
  'use strict';
  const { TIPOS, num, fmt, fmtR, fmtV, fmtT, norm, classDar, classPi, evaluar, pruebaNueva, cfgDe, ancla, hoy } = PR;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const COL = { ok: '#46D483', bad: '#FF6B6B', warn: '#FFB648', na: '#4E5D6E' };

  const S = { pantalla: 'inicio', hist: [], p: null, aj: null, lista: [], busq: '', t: 0, run: false, diag: false, sub: null, pdf: null, urls: new Map(), fallas: [], instalar: null, pushes: 0 };

  // ---------- utilidades ----------
  function getP(o, path) { return path.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o); }
  function setP(o, path, v) { const ks = path.split('.'); let a = o; for (let i = 0; i < ks.length - 1; i++) { if (a[ks[i]] == null || typeof a[ks[i]] !== 'object') a[ks[i]] = /^\d+$/.test(ks[i + 1]) && ks[0] === 'cl' ? [] : {}; a = a[ks[i]]; } a[ks[ks.length - 1]] = v; }
  const badge = (k, t) => '<span class="badge b-' + k + '">' + esc(t) + '</span>';
  let tt;
  function toast(msg, tipo, ms) { const el = $('#toast'); el.textContent = msg; el.className = tipo || ''; el.hidden = false; clearTimeout(tt); tt = setTimeout(() => { el.hidden = true; }, ms || 4200); }
  function dialogo(html, acciones) {
    const d = $('#dialogo');
    d.innerHTML = '<div class="caja" role="dialog" aria-modal="true">' + html + '<div class="fila envuelve">' + acciones.map((a, i) => '<button class="btn ' + (a.clase || 'sec') + ' chico" style="flex:1" data-dlg="' + i + '">' + esc(a.t) + '</button>').join('') + '</div></div>';
    d.hidden = false;
    d.onclick = (e) => { const b = e.target.closest('[data-dlg]'); if (b) { d.hidden = true; const a = acciones[+b.dataset.dlg]; if (a.fn) a.fn(); } else if (e.target === d) d.hidden = true; };
  }
  function urlDe(id) {
    if (!id) return Promise.resolve('');
    if (S.urls.has(id)) return Promise.resolve(S.urls.get(id));
    return DB.archivo(id).then((a) => { if (!a || !a.blob) return ''; const u = URL.createObjectURL(a.blob); S.urls.set(id, u); return u; });
  }
  // Rellena las <img data-arch="id"> después de pintar
  function cargarImgs(root) { $$('img[data-arch]', root || document).forEach((img) => { urlDe(img.dataset.arch).then((u) => { if (u) img.src = u; }); }); }

  // Imagen a JPEG o PNG reducido
  function reducir(file, max, tipo, calidad) {
    return new Promise((ok, mal) => {
      const u = URL.createObjectURL(file); const img = new Image();
      img.onload = () => {
        let w = img.naturalWidth || 800, h = img.naturalHeight || 600; const r = Math.min(1, max / Math.max(w, h)); w = Math.round(w * r); h = Math.round(h * r);
        const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
        if (tipo === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); }
        x.drawImage(img, 0, 0, w, h); URL.revokeObjectURL(u);
        c.toBlob((b) => b ? ok(b) : mal(new Error('imagen')), tipo, calidad || 0.85);
      };
      img.onerror = () => { URL.revokeObjectURL(u); mal(new Error('No se pudo leer la imagen')); };
      img.src = u;
    });
  }
  const fechaCorta = (ts) => { const d = new Date(ts); const p2 = (n) => String(n).padStart(2, '0'); return p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()); };
  const fechaTxt = (iso) => { if (!iso) return '—'; const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? m[3] + '/' + m[2] + '/' + m[1] : iso; };

  // ---------- guardado ----------
  let tg;
  function guardar(inmediato) {
    if (!S.p) return Promise.resolve();
    clearTimeout(tg);
    const hacer = () => { S.p.actualizado = Date.now(); return DB.put('pruebas', S.p).catch(() => toast('No se pudo guardar en este celular.', 'bad')); };
    if (inmediato) return hacer();
    tg = setTimeout(hacer, 500); return Promise.resolve();
  }
  function guardarAj() { return DB.guardarAjustes(S.aj).catch(() => toast('No se pudieron guardar los ajustes.', 'bad')); }

  // ---------- símbolo eléctrico animado ----------
  function simbolo(tipo, k, size, abierto) {
    const st = k === 'on' ? '#45D7F2' : k && COL[k] && k !== 'na' ? COL[k] : '#7F8C9A';
    const glow = (k && k !== 'na') ? 'filter:drop-shadow(0 0 8px ' + st + 'aa)' : '';
    const flujo = (k && k !== 'na' && k !== 'bad') ? ' class="flujo" stroke-dasharray="6 6"' : '';
    const deg = abierto != null ? (abierto ? -34 : 0) : ((k && k !== 'na') ? 0 : -34);
    const blade = '<g style="transform:rotate(' + deg + 'deg);transform-origin:40px 56px;transition:transform .8s cubic-bezier(.2,.8,.2,1)"><path d="M40 56 L40 26"/></g>';
    let g = '';
    if (tipo === 'interruptor') g = '<path d="M40 4 V24"' + flujo + '/><path d="M35 19 L45 29 M45 19 L35 29"/><path d="M40 56 V76"' + flujo + '/>' + blade + '<circle cx="40" cy="56" r="2.8" fill="' + st + '" stroke="none"/>';
    else if (tipo === 'seccionador') g = '<path d="M40 4 V24"' + flujo + '/><path d="M32 24 H48"/><path d="M40 56 V76"' + flujo + '/>' + blade + '<circle cx="40" cy="56" r="2.8" fill="' + st + '" stroke="none"/>';
    else if (tipo === 'trafo') g = '<path d="M40 2 V14"' + flujo + '/><circle cx="40" cy="30" r="16"/><circle cx="40" cy="50" r="16"/><path d="M40 66 V78"' + flujo + '/>';
    else if (tipo === 'tp') g = '<path d="M40 2 V16"' + flujo + '/><circle cx="40" cy="28" r="12"/><circle cx="40" cy="46" r="12"/><path d="M40 58 V66"/><path d="M29 66 H51 M33 71 H47 M37 76 H43"/>';
    else g = '<path d="M2 32 H78"' + flujo + '/><circle cx="40" cy="32" r="13"/><path d="M34 45 V62 M46 45 V62"/><circle cx="34" cy="65" r="2.6" fill="' + st + '" stroke="none"/><circle cx="46" cy="65" r="2.6" fill="' + st + '" stroke="none"/>';
    const halo = (k && k !== 'na') ? '<circle class="pulso" cx="40" cy="40" r="36" fill="' + st + '" stroke="none"/>' : '';
    return '<svg viewBox="0 0 80 80" width="' + (size || 56) + '" height="' + (size || 56) + '" aria-hidden="true" fill="none" stroke="' + st + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="flex:none;overflow:visible;transition:stroke .5s;' + glow + '">' + halo + g + '</svg>';
  }
  const camaraSvg = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';

  // ---------- navegación ----------
  const TITULOS = {
    inicio: () => ['Pruebas eléctricas', 'Contactos y aislamiento'], tipo: () => ['Nueva prueba', 'Elige el equipo'],
    datos: () => ['Datos del equipo', nombreEquipo()], contactos: () => ['Resistencia de contactos', nombreEquipo()],
    aislamiento: () => ['Resistencia de aislamiento', nombreEquipo()], resumen: () => ['Resumen', nombreEquipo()],
    informe: () => ['Firmas y PDF', nombreEquipo()], ajustes: () => ['Ajustes', S.sub ? SUBTIT[S.sub] : 'Empresa, firmas, logos e instrumentos']
  };
  const SUBTIT = { empresa: 'Datos de la empresa', firmantes: 'Firmantes', logos: 'Logos', instrumentos: 'Instrumentos y certificados', copia: 'Copia de seguridad', instalar: 'Instalar la app' };
  function nombreEquipo() { if (!S.p) return ''; const T = TIPOS[S.p.tipo]; return T.nombre + (S.p.bahia ? ' · ' + S.p.bahia : ''); }
  function empujar() { S.hist.push([S.pantalla, S.sub]); try { history.pushState({ n: S.hist.length }, ''); S.pushes++; } catch (e) {} }
  function ir(p, sinHist) {
    if (S.pantalla === 'aislamiento' && p !== 'aislamiento') pararT();
    if (!sinHist && p !== S.pantalla) empujar();
    if (p !== 'ajustes') S.sub = null;
    S.pantalla = p; S.diag = false; render(); window.scrollTo(0, 0);
  }
  function atras() {
    const h = S.hist.pop();
    if (!h) { ir('inicio', true); return; }
    if (S.pantalla === 'aislamiento') pararT();
    S.pantalla = h[0]; S.sub = h[1]; S.diag = false; render(); window.scrollTo(0, 0);
  }

  // ---------- pantallas ----------
  const V = {};

  V.inicio = () => {
    const aviso = DB.enMemoria() ? '<div class="alerta bad">Este navegador no deja guardar datos. Lo que llenes se pierde al cerrar. Instala la app o ábrela en Chrome o Safari.</div>' : '';
    const falta = [];
    if (!S.aj.firmantes.length) falta.push('firmantes');
    if (!S.aj.logos.length) falta.push('logos');
    if (!S.aj.instrumentos.length) falta.push('instrumentos con su certificado');
    const prep = falta.length ? '<div class="card"><h2>Antes de tu primera prueba</h2><p class="mut" style="margin:0">Carga una vez tus ' + esc(falta.join(', ')) + '. Después solo los eliges en cada informe.</p><button class="btn sec" data-a="ir" data-v="ajustes">Abrir ajustes</button></div>' : '';
    const inst = S.instalar ? '<button class="btn sec" data-a="instalar">Instalar la app en este celular</button>' : '';
    return aviso + '<div class="hero" style="border-color:#1E3A48">' + simbolo('interruptor', 'on', 64) + '<div><h2 style="font-size:22px">Contactos y aislamiento</h2><p class="mut" style="margin:4px 0 0">Interruptores, seccionadores, transformadores, TP y TC con veredicto por norma.</p></div></div>'
      + '<button class="btn ancho" data-a="ir" data-v="tipo">Nueva prueba</button>' + prep + inst
      + '<div class="fila sep"><h2 style="font-size:17px">Pruebas guardadas</h2><span class="mut" data-vivo="cuenta"></span></div>'
      + (S.lista.length > 3 ? '<input class="tx" id="busq" data-x="busq" type="search" placeholder="Buscar por cliente, subestación, bahía o informe" value="' + esc(S.busq) + '" autocomplete="off">' : '')
      + '<div class="lista" data-vivo="lista"></div>';
  };
  V.inicio.vivo = {
    cuenta: () => S.lista.length ? S.lista.length + (S.lista.length > 1 ? ' pruebas' : ' prueba') : '',
    lista: () => {
      const q = norm(S.busq);
      const L = S.lista.filter((p) => !q || norm([p.cliente, p.subest, p.bahia, p.numInforme, p.ot, TIPOS[p.tipo].nombre].join(' ')).indexOf(q) >= 0);
      if (!S.lista.length) return '<p class="mut" style="text-align:center;padding:20px 0">Todavía no hay pruebas. Toca Nueva prueba para empezar.</p>';
      if (!L.length) return '<p class="mut">Ninguna prueba coincide con la búsqueda.</p>';
      return L.map((p) => { const ev = evaluar(p); return '<div class="fila"><button class="prueba" data-a="abrir" data-v="' + esc(p.id) + '">' + simbolo(p.tipo, ev.gK, 44) + '<div class="txt"><b>' + esc(TIPOS[p.tipo].nombre + (p.bahia ? ' · ' + p.bahia : '')) + '</b><span>' + esc([p.subest, p.cliente].filter(Boolean).join(' · ') || 'Sin sitio') + '</span><span>' + esc([p.numInforme, fechaTxt(p.fecha)].filter(Boolean).join(' · ')) + '</span></div>' + badge(ev.gK, ev.gTxt) + '</button><button class="icono" data-a="menuPrueba" data-v="' + esc(p.id) + '" aria-label="Más opciones de esta prueba">⋯</button></div>'; }).join('');
    }
  };

  V.tipo = () => '<p class="mut" style="margin:0">Elige el equipo que vas a probar. Cada uno trae sus pruebas, campos y normas.</p>' + Object.keys(TIPOS).map((k) => '<button class="tipoCard" data-a="crear" data-v="' + k + '">' + simbolo(k, 'on', 60) + '<div><b>' + esc(TIPOS[k].nombre) + '</b><span>' + esc(TIPOS[k].sub) + '</span></div></button>').join('');

  // Campo de texto ligado a la prueba
  function campo(lbl, path, o) {
    o = o || {};
    const v = getP(S.p, path);
    return '<label class="campo' + (o.full ? ' full' : '') + '">' + esc(lbl) + '<input class="tx" data-f="' + path + '" value="' + esc(v == null ? '' : v) + '" type="' + (o.type || 'text') + '"' + (o.im ? ' inputmode="' + o.im + '"' : '') + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.lista ? ' data-lista="' + o.lista + '"' : '') + ' autocomplete="off" autocorrect="off" autocapitalize="' + (o.cap || 'sentences') + '" spellcheck="false"></label>' + (o.lista ? '<div class="sugs full" id="sg-' + o.lista + '" hidden></div>' : '');
  }
  function listaDe(id) {
    const p = S.p, placa = p.placa || {};
    if (id === 'marca') return (S.aj.marcasExtra || []).concat(PR.MARCAS_TIPO[p.tipo] || []).concat(PR.MARCAS.filter((m) => (PR.MARCAS_TIPO[p.tipo] || []).indexOf(m) < 0));
    if (id === 'kv' || id === 'kvat' || id === 'kvbt') return PR.TENSIONES_KV;
    if (id === 'grupo') return PR.GRUPOS;
    if (id === 'in' && (p.tipo === 'interruptor' || p.tipo === 'seccionador')) return PR.CORRIENTES;
    if (id === 'medio' && p.tipo === 'interruptor') return PR.MEDIOS;
    if (id === 'mando' && p.tipo === 'seccionador') return PR.MANDOS;
    if (id === 'modelo' && p.tipo === 'interruptor') return PR.MODELOS[norm(placa.marca)] || null;
    return null;
  }
  function pintarSugs(id, filtrar) {
    const box = $('#sg-' + id); if (!box) return;
    const lista = listaDe(id); if (!lista || !lista.length) { box.hidden = true; return; }
    const esKv = /^kv/.test(id);
    const raw = String((S.p.placa || {})[id] || '').trim();
    const q = esKv ? raw.replace(',', '.') : norm(raw); const qn = num(raw);
    let out = lista.slice();
    if (filtrar && q !== '') out = esKv ? lista.filter((m) => String(m).replace(',', '.').indexOf(q) === 0 || (num(m) < 1 && String(Math.round(num(m) * 1000)).indexOf(q) === 0)) : lista.filter((m) => norm(m).indexOf(q) >= 0);
    const tit = { marca: 'Marcas sugeridas', grupo: 'Grupos de conexión', in: 'Corrientes normalizadas', medio: 'Medios de extinción', mando: 'Tipo de mando', modelo: 'Modelos de ' + ((S.p.placa || {}).marca || '') }[id] || 'Tensiones normalizadas';
    if (!out.length) { box.hidden = true; return; }
    box.innerHTML = '<span class="t">' + esc(tit) + '</span>' + out.map((m) => { const on = esKv ? (qn != null && num(m) === qn) : (raw !== '' && norm(m) === norm(raw)); const lb = esKv ? (num(m) < 1 ? Math.round(num(m) * 1000) + ' V' : m + ' kV') : id === 'in' ? m + ' A' : m; return '<button type="button" class="sug' + (on ? ' on' : '') + '" data-sug="' + esc(id) + '" data-v="' + esc(m) + '">' + esc(lb) + '</button>'; }).join('');
    box.hidden = false;
  }
  function recordarMarca() {
    const v = String((S.p.placa || {}).marca || '').trim(); if (v.length < 2) return;
    const todas = PR.MARCAS.concat(PR.MARCAS_TIPO[S.p.tipo] || [], S.aj.marcasExtra || []);
    if (todas.some((m) => norm(m) === norm(v))) return;
    S.aj.marcasExtra = [v].concat(S.aj.marcasExtra || []).slice(0, 200); guardarAj();
    toast('Marca «' + v + '» guardada. Te aparecerá sugerida la próxima vez.');
  }

  // Grupo de fotos de respaldo
  function fotosDe(k) { return (S.p.fotos || []).filter((f) => f.k === k); }
  function botonCam(k, etq) {
    const n = (S.p.fotos || []).filter((f) => f.k === k && f.etq === etq).length;
    return '<label class="cam' + (n ? ' hay' : '') + '" aria-label="Tomar foto: ' + esc(etq) + '">' + camaraSvg + (n ? '<i>' + n + '</i>' : '') + '<input type="file" accept="image/*" capture="environment" data-foto="' + esc(k) + '" data-etq="' + esc(etq) + '"></label>';
  }
  function grupoFotos(k, etq, pista) {
    const L = fotosDe(k);
    return '<div class="fila envuelve" style="gap:8px"><label class="subir" style="flex:1 1 220px">' + camaraSvg + '<div><b>' + (L.length ? 'Tomar otra foto' : 'Tomar foto') + '</b><span>' + esc(pista) + '</span></div><input type="file" accept="image/*" capture="environment" data-foto="' + esc(k) + '" data-etq="' + esc(etq) + '"></label>'
      + '<label class="subir" style="flex:1 1 140px"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 6"/></svg><div><b>Galería</b><span>Elegir fotos</span></div><input type="file" accept="image/*" multiple data-foto="' + esc(k) + '" data-etq="' + esc(etq) + '"></label></div>'
      + (L.length ? '<div class="fotos">' + L.map((f) => '<div class="foto"><img data-arch="' + esc(f.arch) + '" alt="' + esc(f.nombre) + '"><input class="tx" data-fnom="' + esc(f.id) + '" value="' + esc(f.nombre) + '" aria-label="Nombre de la foto"><button class="quitar" data-a="quitarFoto" data-v="' + esc(f.id) + '">Quitar</button></div>').join('') + '</div><p class="peq" style="margin:0">' + L.length + (L.length > 1 ? ' fotos van' : ' foto va') + ' en el anexo del informe con su nombre. Toca el nombre para cambiarlo.</p>' : '');
  }
  function agregarFotos(input) {
    const files = Array.from(input.files || []); if (!files.length) return;
    const k = input.dataset.foto, etq = input.dataset.etq;
    const p2 = (n) => String(n).padStart(2, '0');
    Promise.all(files.map((f) => reducir(f, 1600, 'image/jpeg', 0.82).then((b) => DB.guardarArchivo(b, f.name || 'foto.jpg')))).then((ids) => {
      ids.forEach((id) => {
        const d = new Date(); const sello = p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
        const equipo = (S.p.bahia || '').trim() || TIPOS[S.p.tipo].corto;
        const previas = S.p.fotos.filter((y) => y.k === k && y.etq === etq).length;
        S.p.fotos.push({ id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), k: k, etq: etq, arch: id, nombre: [equipo, etq + (previas ? ' (' + (previas + 1) + ')' : ''), sello].join(' · ') });
      });
      guardar(true); render(true); toast(ids.length > 1 ? ids.length + ' fotos guardadas.' : 'Foto guardada con su nombre.');
    }).catch(() => toast('No se pudo guardar la foto.', 'bad'));
    try { input.value = ''; } catch (e) {}
  }

  V.datos = () => {
    const p = S.p, T = TIPOS[p.tipo];
    const placa = T.placa.map((x) => { const lista = listaDe(x[0]) ? x[0] : null; return campo(x[1], 'placa.' + x[0], { ph: x[2], lista: lista, full: x[0] === 'marca', im: /^(kv|kvat|kvbt|in|mva|nucleos|burden)$/.test(x[0]) ? 'decimal' : null, cap: x[0] === 'marca' ? 'words' : 'none' }); }).join('');
    const medio = T.tabla === 5 ? '<div class="full"><p class="campo" style="margin:0 0 6px;font-size:13px;font-weight:600;color:var(--mut)">Medio aislante</p><div class="chips">' + [['aceite', 'En aceite'], ['seco', 'Seco']].map((m) => '<button class="chip' + (p.medio === m[0] ? ' on' : '') + '" data-a="set" data-k="medio" data-v="' + m[0] + '">' + m[1] + '</button>').join('') + '</div></div>' : '';
    const tests = (T.contactos ? '<button class="test" data-a="ir" data-v="contactos" data-vivo-cls="cCard"><span data-vivo="cSim"></span><div class="txt"><b>Resistencia de contactos</b><span>3 polos · micro-ohmímetro</span></div><span data-vivo="cBadge"></span></button>' : '')
      + '<button class="test" data-a="ir" data-v="aislamiento" data-vivo-cls="aCard"><span data-vivo="aSim"></span><div class="txt"><b>Resistencia de aislamiento</b><span data-vivo="aDesc"></span></div><span data-vivo="aBadge"></span></button>';
    return '<div class="hero" data-vivo-cls="heroDatos"><span data-vivo="heroSim"></span><div style="flex:1"><b style="font-size:16px">' + esc(T.nombre) + '</b><p class="peq" style="margin:4px 0 0" data-vivo="progreso"></p></div></div>'
      + '<div class="card"><h2>Informe</h2><div class="grid2">' + campo('N.º de informe', 'numInforme', { cap: 'characters' }) + campo('Orden de trabajo', 'ot', { cap: 'characters' }) + '<label class="campo full">Fecha de la prueba<input class="tx" type="date" data-f="fecha" value="' + esc(p.fecha) + '"></label></div></div>'
      + '<div class="card"><h2>Cliente y sitio</h2><div class="grid2">' + campo('Cliente', 'cliente', { full: true, cap: 'words' }) + campo('NIT del cliente', 'nit', { im: 'numeric', ph: 'Ej. 900123456-7' }) + campo('Ciudad o ubicación', 'ubicacion', { cap: 'words' }) + campo('Subestación', 'subest', { cap: 'words' }) + campo('Bahía o identificación', 'bahia', { cap: 'words', ph: 'Ej. Bahía L1' }) + '</div></div>'
      + '<div class="card"><h2>Datos de placa</h2><div class="grid2">' + placa + medio + '</div><p class="peq" style="margin:0">' + (T.tabla === 1 ? 'Con la tensión nominal la app elige la tensión de prueba y el mínimo de aislamiento (ANSI/NETA ATS-2025, Tabla 100.1).' : 'Con la tensión y el medio aislante la app elige la tensión de prueba y el mínimo a 20 °C (ANSI/NETA ATS-2025, Tabla 100.5).') + '</p>' + grupoFotos(p.tipo + ':placa', 'Datos de placa', 'Placa del equipo, etiquetas') + '</div>'
      + '<div class="card"><h2>Condiciones de la prueba</h2><div class="grid3">' + campo('Ambiente (°C)', 'tempAmb', { im: 'decimal', type: 'text' }) + campo(T.tabla === 5 && p.medio === 'aceite' ? 'Aceite (°C)' : 'Equipo (°C)', 'temp', { im: 'decimal' }) + campo('Humedad (%)', 'hum', { im: 'decimal' }) + '</div><p class="peq" style="margin:0">La temperatura del equipo corrige el aislamiento a 20 °C. Con la humedad la app calcula el punto de rocío.</p></div>'
      + '<h2 style="font-size:17px">Pruebas</h2>' + tests
      + '<button class="btn sec ancho" data-a="ir" data-v="resumen">Ver resumen</button>';
  };
  const camposDatos = () => { const p = S.p, T = TIPOS[p.tipo]; return [p.cliente, p.subest, p.bahia, p.numInforme].concat(T.placa.map((x) => (p.placa || {})[x[0]])); };
  const testCls = (k) => 'test' + (k !== 'na' ? ' k-' + k : '');
  V.datos.vivo = {
    heroSim: () => { const c = camposDatos(); const r = c.filter((x) => x != null && String(x).trim() !== '').length / c.length; return simbolo(S.p.tipo, r < 0.34 ? 'na' : r < 1 ? 'on' : 'ok', 64); },
    progreso: () => { const c = camposDatos(); const n = c.filter((x) => x != null && String(x).trim() !== '').length; return n + ' de ' + c.length + ' datos · el símbolo se energiza a medida que completas'; },
    cSim: () => { const e = evaluar(S.p); return simbolo(S.p.tipo, e.c.cK === 'na' && e.c.got ? 'on' : e.c.cK, 44); },
    cBadge: () => { const e = evaluar(S.p); return badge(e.c.cK, e.c.cTxt); },
    aSim: () => { const e = evaluar(S.p); return simbolo(S.p.tipo, e.a.aK === 'na' && e.a.done ? 'on' : e.a.aK, 44); },
    aBadge: () => { const e = evaluar(S.p); return badge(e.a.aK, e.a.aTxt); },
    aDesc: () => { const e = evaluar(S.p); return e.a.cfgs.length + ' configuraciones · ' + (e.a.piOn ? 'IP y DAR' : e.T.solo1 ? 'lectura a 1 min' : 'DAR'); }
  };
  V.datos.cls = { cCard: () => testCls(evaluar(S.p).c.cK), aCard: () => testCls(evaluar(S.p).a.aK), heroDatos: () => 'hero' };

  // Selector de instrumento (micro o megóhmetro)
  function selInstr(clase) {
    const L = S.aj.instrumentos.filter((x) => x.clase === clase);
    const campoK = clase === 'micro' ? 'instMicro' : 'instMeg';
    const nombre = clase === 'micro' ? 'micro-ohmímetro' : 'megóhmetro';
    if (!L.length) return '<div class="fila sep envuelve"><span class="mut">No hay ' + nombre + ' guardado.</span><button class="btn sec chico" data-a="irAj" data-v="instrumentos">Agregar instrumento</button></div>';
    return '<div class="chips">' + L.map((x) => '<button class="chip' + (S.p[campoK] === x.id ? ' on' : '') + '" data-a="set" data-k="' + campoK + '" data-v="' + esc(x.id) + '">' + esc(x.nombre + (x.serie ? ' · ' + x.serie : '')) + '</button>').join('') + '</div>';
  }
  function bloqueDiag(props, pasos) {
    return '<button class="toggle" data-a="diag" aria-expanded="' + S.diag + '"><span>' + (S.diag ? 'Ocultar diagrama de conexión' : 'Ver diagrama de conexión') + '</span><span style="transform:rotate(' + (S.diag ? 180 : 0) + 'deg);transition:transform .3s">▾</span></button>'
      + (S.diag ? '<div class="diag" data-vivo="diag"></div>' : '');
  }

  V.contactos = () => {
    const p = S.p, e = evaluar(p);
    const polos = e.c.polos.map((po, i) => '<div class="polo"><span class="letra" data-vivo-cls="letra' + i + '">' + po.letra + '</span><input class="tx" data-f="cl.' + i + '" value="' + esc(p.cl[i] || '') + '" inputmode="decimal" placeholder="Polo ' + po.letra + ' en µΩ" aria-label="Lectura del polo ' + po.letra + ' en microohmios" autocomplete="off">' + botonCam(p.tipo + ':contactos', 'Resistencia de contactos, polo ' + po.letra) + '<div class="est" data-vivo="est' + i + '"></div></div>').join('');
    return '<div class="card"><h2>Conexión</h2>' + bloqueDiag() + '</div>'
      + '<div class="card"><h2>Micro-ohmímetro</h2>' + selInstr('micro') + '</div>'
      + '<div class="card"><h2>Corriente de prueba</h2><div class="chips" data-vivo="corrChips"></div><div data-vivo="corrMsg"></div></div>'
      + '<div class="card"><h2>Límite por polo</h2><div class="grid2">' + campo('Valor de fábrica (µΩ)', 'fabrica', { im: 'decimal', ph: 'Del protocolo de fábrica' }) + campo('Límite máximo (µΩ)', 'limite', { im: 'decimal', ph: 'Dato del fabricante' }) + '</div><div data-vivo="limMsg"></div></div>'
      + '<div class="card" data-vivo-cls="cRes"><div class="fila sep"><h2>Lecturas</h2><span data-vivo="cBadge"></span></div>' + polos
      + '<div class="cifras"><div class="cifra"><small>Desviación</small><b data-vivo="desv"></b></div><div class="cifra"><small>Máx. permitida</small><b>50 %</b></div><div class="cifra"><small>Corriente</small><b data-vivo="corr"></b></div></div>'
      + '<div data-vivo="cFail"></div><p class="peq" style="margin:0" data-vivo="crit"></p></div>'
      + '<div class="card"><h2>Fotos de respaldo</h2>' + grupoFotos(p.tipo + ':contactos', 'Resistencia de contactos', 'Pantalla del micro-ohmímetro por polo') + '</div>'
      + '<button class="btn ancho" data-a="ir" data-v="aislamiento">Seguir con aislamiento</button>';
  };
  V.contactos.vivo = {
    diag: () => { const pol = ['A', 'B', 'C'].find((l, i) => num(S.p.cl[i]) == null) || 'A'; const d = Diagrama.svg({ tipo: S.p.tipo, modo: 'micro', polo: pol }); return d.svg + leyenda(d.leyenda) + '<ol class="pasos"><li>Rojos I+ y V+ a la entrada del polo ' + pol + ', negros V− e I− a la salida. Las puntas de tensión van por dentro de las de corriente.</li><li>Equipo cerrado, desenergizado y aterrizado en un solo lado.</li></ol>'; },
    corrChips: () => { const e = evaluar(S.p); return [10, 50, 100, 200, 300, 600].map((a) => '<button class="chip' + (S.p.corriente === a ? (e.c.inNom != null && a > e.c.inNom ? ' err' : ' on') : '') + '" data-a="corr" data-v="' + a + '">' + a + ' A</button>').join(''); },
    corrMsg: () => {
      const e = evaluar(S.p), c = S.p.corriente;
      if (e.c.inNom != null && c > e.c.inNom) return '<div class="alerta bad">' + c + ' A supera la corriente nominal de ' + fmt(e.c.inNom, 0) + ' A del equipo (IEC 62271-1). Puede calentar y dañar los contactos. Baja la corriente antes de inyectar.</div>';
      let t = '<p class="peq" style="margin:0">Recomendado: ' + e.c.corrRec + ' A DC. IEC 62271-1 pide entre 50 A y la corriente nominal' + (e.c.inNom != null ? ' (' + fmt(e.c.inNom, 0) + ' A).' : '. Ingresa la corriente nominal en los datos de placa para fijar el máximo.') + '</p>';
      if (c < e.c.corrRec) t += '<div class="alerta warn">Con ' + c + ' A la película de óxido de los contactos puede dar una lectura falsamente alta. ' + (c < 50 ? 'IEC 62271-1 pide al menos 50 A. ' : '') + 'Usa ' + e.c.corrRec + ' A si el micro-ohmímetro lo permite.</div>';
      return t;
    },
    limMsg: () => {
      const fab = num(S.p.fabrica), lim = num(S.p.limite);
      let t = '';
      if (fab != null) { const sug = Math.round(fab * 1.2 * 10) / 10; t += lim === sug ? '<p class="peq" style="margin:0">Límite = 1,2 × valor de fábrica (IEC 62271-1).</p>' : '<button class="btn sec chico" data-a="limFab">Usar 1,2 × fábrica = ' + fmt(sug, 1) + ' µΩ</button>'; }
      if (lim == null) t += '<p class="peq" style="margin:0">Sin el límite del fabricante la app solo revisa la desviación entre polos y el resultado queda como Falta límite.</p>';
      return t;
    },
    cBadge: () => { const e = evaluar(S.p); return badge(e.c.cK, e.c.cTxt); },
    desv: () => { const e = evaluar(S.p); return e.c.desv == null ? '—' : fmt(e.c.desv, 1) + ' %'; },
    corr: () => S.p.corriente + ' A',
    cFail: () => { const e = evaluar(S.p); const malos = e.c.polos.filter((x) => x.k === 'bad'); return malos.length ? '<div class="alerta bad">' + esc(malos.map((x) => 'Polo ' + x.letra + ': ' + fmt(x.v, 1) + ' µΩ supera el límite de ' + fmt(e.c.lim, 1) + ' µΩ').join('. ')) + '. Revisa y limpia los contactos, verifica la conexión de las puntas y repite la medición.</div>' : (e.c.desvBad ? '<div class="alerta warn">La desviación entre polos pasa del 50 %. Revisa el polo de mayor valor.</div>' : ''); },
    crit: () => 'Criterio: ' + evaluar(S.p).c.criterio,
    est0: () => estPolo(0), est1: () => estPolo(1), est2: () => estPolo(2)
  };
  function estPolo(i) { const po = evaluar(S.p).c.polos[i]; return po.v == null ? '' : badge(po.k, po.txt); }
  V.contactos.cls = { cRes: () => 'card' + (evaluar(S.p).c.cK !== 'na' ? ' k-' + evaluar(S.p).c.cK : ''), letra0: () => letraCls(0), letra1: () => letraCls(1), letra2: () => letraCls(2) };
  function letraCls(i) { const po = evaluar(S.p).c.polos[i]; return 'letra' + (po.k !== 'na' ? ' k-' + po.k : ''); }
  function leyenda(L) { return '<div class="leyenda">' + L.map((x) => '<div><span style="' + esc(x.sw) + '"></span>' + esc(x.t) + '</div>').join('') + '</div>'; }

  // Aislamiento
  function cfgActual(e) { const ci = Math.min(S.p.cfg || 0, e.a.cfgs.length - 1); return e.a.cfgs[ci]; }
  function filasLect(e) { const T = e.T; return (T.solo1 ? [['r60', '1 min', 60]] : [['r15', '15 s', 15], ['r30', '30 s', 30], ['r60', '1 min', 60]]).concat(e.a.piOn ? [['r600', '10 min', 600]] : []); }
  V.aislamiento = () => {
    const p = S.p, e = evaluar(p), cur = cfgActual(e), T = e.T;
    const filas = filasLect(e).map((r) => '<div class="lect"><span class="lb" data-vivo-cls="lb' + r[2] + '">' + r[1] + '</span><input class="tx" data-f="lect.' + cur.i + '.' + r[0] + '" value="' + esc(cur.L[r[0]] || '') + '" inputmode="decimal" placeholder="' + esc(p.unidad) + '" aria-label="Lectura a ' + r[1] + ' en ' + esc(p.unidad) + '" autocomplete="off">' + botonCam(cur.i + ':aisl', 'Aislamiento, ' + cur.nombre + ', lectura ' + r[1]) + '</div>').join('');
    const ipOpc = e.a.seco ? '<button class="chip' + (p.ipExtra ? ' on' : '') + '" data-a="ip">' + (p.ipExtra ? 'Con lectura de 10 min (IP)' : 'Agregar lectura de 10 min (IP)') + '</button><p class="peq" style="margin:0">Aislamiento seco: la prueba dura 1 minuto. El índice de polarización es opcional.</p>' : '';
    return '<div class="chips scroll" data-vivo="cfgChips"></div>'
      + '<div class="card"><div class="fila sep"><div><h2>' + esc((cur.i + 1) + '. ' + cur.nombre) + '</h2><p class="peq" style="margin:4px 0 0">' + esc(cur.det) + ' · configuración ' + (cur.i + 1) + ' de ' + e.a.cfgs.length + '</p></div><span data-vivo="curBadge"></span></div>' + bloqueDiag() + '</div>'
      + '<div class="card"><h2>Megóhmetro</h2>' + selInstr('meg') + '</div>'
      + '<div class="card"><h2>Tensión de prueba</h2><div class="chips" data-vivo="voltChips"></div><div data-vivo="voltMsg"></div>' + ipOpc + '</div>'
      + '<div class="card"><div class="fila sep"><h2>Lecturas</h2><div class="chips">' + ['MΩ', 'GΩ'].map((u) => '<button class="chip' + (p.unidad === u ? ' on' : '') + '" data-a="unidad" data-v="' + u + '">' + u + '</button>').join('') + '</div></div>'
      + '<div class="reloj"><span data-vivo="anillo"></span><div style="flex:1"><div class="t" data-vivo="tiempo"></div><p class="peq" style="margin:2px 0 0" data-vivo="prox"></p></div></div><div class="fila"><button class="btn chico" style="flex:1" data-a="reloj" data-vivo="relojBtn"></button><button class="btn sec chico" data-a="relojCero">Reiniciar</button></div>'
      + filas + '</div>'
      + '<div class="card" data-vivo-cls="aRes"><div class="fila sep"><h2>Resultado</h2><span data-vivo="curBadge2"></span></div><div class="cifras" data-vivo="cifras"></div><div data-vivo="aFail"></div><ul class="pasos" data-vivo="crit"></ul></div>'
      + '<div class="card" data-vivo-cls="cond"><div class="fila sep"><h2>Temperatura y humedad</h2><span data-vivo="humBadge"></span></div><div class="grid3">' + campo('Ambiente (°C)', 'tempAmb', { im: 'decimal' }) + campo(e.a.aceite ? 'Aceite (°C)' : 'Equipo (°C)', 'temp', { im: 'decimal' }) + campo('Humedad (%)', 'hum', { im: 'decimal' }) + '</div><div class="cifras" data-vivo="condCifras"></div><p class="peq" style="margin:0">La humedad no tiene factor de corrección en IEEE 43 ni en NETA. La app te avisa si el equipo está cerca del punto de rocío, porque ahí la lectura sale baja. Si la humedad pasa de 80 %, usa guarda y limpia los aisladores.</p></div>'
      + '<div class="card"><h2>Fotos de respaldo</h2>' + grupoFotos(cur.i + ':aisl', 'Aislamiento, ' + cur.nombre, 'Pantalla del megóhmetro en esta configuración') + '</div>'
      + '<div class="card"><h2>Observaciones</h2><textarea class="tx" data-f="obsAisl" placeholder="Limpieza de aisladores, guarda usada, condiciones de la medición…">' + esc(p.obsAisl || '') + '</textarea></div>'
      + '<div class="fila">' + (cur.i < e.a.cfgs.length - 1 ? '<button class="btn" style="flex:1" data-a="cfg" data-v="' + (cur.i + 1) + '">Siguiente configuración</button>' : '') + '<button class="btn ' + (cur.i < e.a.cfgs.length - 1 ? 'sec' : '') + '" style="flex:1" data-a="ir" data-v="resumen">Ver resumen</button></div>';
  };
  function voltChip(cur, v) { return '<button class="chip' + (v === cur.volt ? (cur.R && v > cur.R.v ? ' err' : ' on') : '') + '" data-a="volt" data-v="' + v + '">' + fmtV(v) + '</button>'; }
  V.aislamiento.vivo = {
    cfgChips: () => { const e = evaluar(S.p), cur = cfgActual(e); return e.a.cfgs.map((c) => '<button class="chip' + (c.i === cur.i ? ' on' : c.R60 != null ? ' hecho-' + (c.k === 'na' ? 'warn' : c.k) : '') + '" data-a="cfg" data-v="' + c.i + '">' + esc((c.i + 1) + '. ' + c.nombre + (c.R60 != null ? ' ✓' : '')) + '</button>').join(''); },
    curBadge: () => { const cur = cfgActual(evaluar(S.p)); return badge(cur.k, cur.txt); },
    curBadge2: () => { const cur = cfgActual(evaluar(S.p)); return badge(cur.k, cur.txt); },
    diag: () => {
      const e = evaluar(S.p), cur = cfgActual(e), cn = cur.cn;
      const d = Diagrama.svg({ tipo: S.p.tipo, modo: 'mego', l: ancla(cn[0]), e: ancla(cn[1]), g: ancla(cn[2]), lTxt: cn[0], eTxt: cn[1], gTxt: cn[2], abierto: /abierto/.test(cur.nombre) });
      return d.svg + leyenda(d.leyenda) + '<ol class="pasos"><li>Rojo L (línea) → ' + esc(cn[0]) + ' · Negro E (tierra) → ' + esc(cn[1]) + ' · Azul G (guarda) → ' + esc(cn[2] || 'no se usa') + '.</li>' + (cn[3] ? '<li>' + esc(cn[3]) + '</li>' : '') + '<li>Antes de conectar: equipo desenergizado, aislado y aterrizado. Al terminar, descárgalo a tierra.</li></ol>';
    },
    voltChips: () => { const cur = cfgActual(evaluar(S.p)); return [500, 1000, 2500, 5000, 10000, 15000].map((v) => voltChip(cur, v)).join(''); },
    voltMsg: () => {
      const cur = cfgActual(evaluar(S.p)); if (!cur.R) return '<p class="peq" style="margin:0">Ingresa la tensión nominal en los datos del equipo para calcular la tensión de prueba y el mínimo según norma.</p>';
      const R = cur.R, para = R.sec ? ' para circuitos secundarios' : ' para equipo de ' + fmt(R.kv, 1) + ' kV';
      if (cur.volt > R.v) return '<div class="alerta bad">' + fmtV(cur.volt) + ' supera la tensión recomendada de ' + fmtV(R.v) + para + ' (' + R.ref + '). Puede dañar el aislamiento del equipo en prueba. Baja la tensión antes de energizar.</div>';
      let t = '<p class="peq" style="margin:0">Recomendado: ' + fmtV(R.v) + ' y mínimo ' + fmtR(R.min) + ' a 20 °C' + para + ' (' + R.ref + ').</p>';
      if (cur.volt < R.v) t += '<div class="alerta warn">Con ' + fmtV(cur.volt) + ' la prueba puede no detectar defectos del aislamiento. La norma recomienda ' + fmtV(R.v) + para + '. Súbela si el fabricante lo permite.</div>';
      return t;
    },
    anillo: () => { const e = evaluar(S.p), maxT = e.a.piOn ? 600 : 60, C = 2 * Math.PI * 30; const off = C * (1 - Math.min(S.t / maxT, 1)); return '<svg viewBox="0 0 72 72" width="72" height="72"><circle cx="36" cy="36" r="30" fill="none" stroke="#263241" stroke-width="6"/><circle cx="36" cy="36" r="30" fill="none" stroke="#45D7F2" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 36 36)" style="transition:stroke-dashoffset 1s linear;filter:drop-shadow(0 0 6px rgba(69,215,242,.6))"/></svg>'; },
    tiempo: () => { const e = evaluar(S.p); return fmtT(S.t) + ' <small class="mut">de ' + (e.a.piOn ? '10:00' : '1:00') + '</small>'; },
    prox: () => {
      const e = evaluar(S.p), filas = filasLect(e), marks = filas.map((r) => r[2]); const t = S.t;
      const lab = (mk) => (filas.find((r) => r[2] === mk) || [0, ''])[1];
      const nowM = marks.find((mk) => t >= mk && t < mk + 6), nextM = marks.find((mk) => mk > t);
      if (nowM != null && (S.run || t > 0)) return 'Toma ahora la lectura de ' + lab(nowM) + '.';
      if (nextM != null) return t === 0 ? 'Inicia junto con el megóhmetro. Te aviso en cada lectura.' : 'Próxima lectura: ' + lab(nextM) + ', faltan ' + fmtT(nextM - t) + '.';
      return 'Medición terminada.';
    },
    relojBtn: () => S.run ? 'Pausar' : S.t > 0 ? 'Seguir' : 'Iniciar',
    cifras: () => {
      const e = evaluar(S.p), cur = cfgActual(e), T = e.T;
      const r1k = cur.R20 == null || cur.min == null ? 'na' : cur.R20 >= cur.min ? 'ok' : 'bad';
      const dc = classDar(cur.dar), pc = classPi(cur.pi);
      return '<div class="cifra"><small>R 1 min a 20 °C</small><b>' + fmtR(cur.R20) + '</b>' + badge(r1k, r1k === 'ok' ? '≥ mínimo' : r1k === 'bad' ? '< mínimo' : 'Sin dato') + '</div>'
        + '<div class="cifra"><small>DAR</small><b>' + (T.solo1 ? 'No aplica' : fmt(cur.dar, 2)) + '</b>' + badge(T.solo1 ? 'na' : dc[0], T.solo1 ? '—' : dc[1]) + '</div>'
        + '<div class="cifra"><small>IP</small><b>' + (e.a.piOn ? fmt(cur.pi, 2) : e.a.seco ? 'Opcional' : 'No aplica') + '</b>' + badge(e.a.piOn ? pc[0] : 'na', e.a.piOn ? pc[1] : '—') + '</div>';
    },
    aFail: () => { const cur = cfgActual(evaluar(S.p)); if (cur.k !== 'bad') return ''; return '<div class="alerta bad">' + ((cur.min != null && cur.R20 != null && cur.R20 < cur.min) ? 'R 1 min a 20 °C de ' + fmtR(cur.R20) + ' está por debajo del mínimo de ' + fmtR(cur.min) + '. ' : '') + ((cur.pi != null && cur.pi < 1) ? 'IP de ' + fmt(cur.pi, 2) + ' es menor que 1,0. ' : '') + 'Revisa limpieza y humedad de los aisladores, las conexiones y la guarda, y repite la prueba.</div>'; },
    crit: () => criterios(evaluar(S.p)).map((t) => '<li>' + esc(t) + '</li>').join(''),
    humBadge: () => { const k = evaluar(S.p).a.humK; return badge(k, { ok: 'Sin condensación', warn: 'Precaución', bad: 'Riesgo de condensación', na: 'Faltan datos' }[k]); },
    condCifras: () => { const a = evaluar(S.p).a; return '<div class="cifra"><small>Factor a 20 °C</small><b>' + (a.kRaw == null ? '—' : '× ' + fmt(a.K, 2)) + '</b><span class="peq">Tabla 100.14 · ' + (a.aceite ? 'aceite' : 'sólido') + '</span></div><div class="cifra"><small>Punto de rocío</small><b>' + (a.td == null ? '—' : fmt(a.td, 1) + ' °C') + '</b></div><div class="cifra"><small>Margen</small><b>' + (a.margen == null ? '—' : fmt(a.margen, 1) + ' °C') + '</b></div>'; }
  };
  function criterios(e) {
    const cur = cfgActual(e), a = e.a, T = e.T; const L = [];
    L.push('Mínimo: ' + (cur.min != null ? fmtR(cur.min) : '(falta la tensión nominal)') + ' a 20 °C · ' + (cur.R ? cur.R.ref : 'ingresa la tensión nominal en los datos de placa') + ' · prueba a ' + fmtV(cur.volt) + '.');
    if (a.piOn) L.push('IP: ≥ 2,0 bueno, entre 1,0 y 2,0 revisar, < 1,0 no cumple (IEEE 43-2013, IEEE C57.152-2013).');
    else L.push(T.solo1 ? 'Interruptor y seccionador: una sola lectura a 1 minuto. IP y DAR no aplican.' : a.seco ? 'Aislamiento seco: prueba de 1 minuto con DAR informativo. El IP es opcional.' : 'El DAR es informativo (IEEE 43-2013).');
    L.push(a.kRaw == null ? 'Sin temperatura del equipo: la lectura no se corrigió a 20 °C.' : 'Corregido a 20 °C con factor ' + fmt(a.K, 2) + ' para ' + fmt(a.tC, 1) + ' °C (ANSI/NETA ATS-2025 Tabla 100.14, aislamiento ' + (a.aceite ? 'en aceite' : 'sólido') + ').');
    if (a.humK === 'bad' || a.humK === 'warn') L.push('Humedad: el equipo está ' + fmt(a.margen, 1) + ' °C por encima del punto de rocío. Con riesgo de condensación la lectura puede salir baja.');
    if (a.piOn && cur.R60 != null && cur.R60 > 5000) L.push('Con R 1 min mayor a 5 GΩ el IP puede no ser concluyente (IEEE 43-2013).');
    return L;
  }
  V.aislamiento.cls = {
    aRes: () => { const k = cfgActual(evaluar(S.p)).k; return 'card' + (k !== 'na' ? ' k-' + k : ''); },
    cond: () => { const k = evaluar(S.p).a.humK; return 'card' + (k === 'bad' ? ' k-bad' : k === 'warn' ? ' k-warn' : ''); },
    lb15: () => lbCls(15), lb30: () => lbCls(30), lb60: () => lbCls(60), lb600: () => lbCls(600)
  };
  function lbCls(mk) { return 'lb' + ((S.run || S.t > 0) && S.t >= mk && S.t < mk + 6 ? ' ahora' : ''); }

  // Reloj de la prueba de aislamiento
  let iv = null, actx = null;
  function pitido() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; g.gain.value = 0.15; o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.25); } catch (e) {} try { navigator.vibrate && navigator.vibrate(250); } catch (e) {} }
  function pararT() { clearInterval(iv); iv = null; S.run = false; }
  function reloj() {
    if (S.run) { pararT(); vivo(); return; }
    const e = evaluar(S.p), maxT = e.a.piOn ? 600 : 60, marks = filasLect(e).map((r) => r[2]);
    S.run = true; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); } catch (x) {}
    iv = setInterval(() => { S.t++; if (marks.indexOf(S.t) >= 0) pitido(); if (S.t >= maxT + 6) pararT(); if (S.pantalla === 'aislamiento') vivo(['anillo', 'tiempo', 'prox', 'relojBtn'], true); }, 1000);
    vivo();
  }

  V.resumen = () => {
    const p = S.p, e = evaluar(p), T = e.T, a = e.a;
    const datos = [['Informe', p.numInforme], ['Orden de trabajo', p.ot], ['Cliente', p.cliente], ['NIT', p.nit], ['Ubicación', p.ubicacion], ['Subestación', p.subest], ['Bahía', p.bahia], ['Fecha', fechaTxt(p.fecha)]]
      .concat(T.placa.map((x) => [x[1], (p.placa || {})[x[0]]])).concat(T.tabla === 5 ? [['Medio aislante', p.medio === 'aceite' ? 'En aceite' : 'Seco']] : [])
      .concat([['Temp. ambiente', p.tempAmb ? p.tempAmb + ' °C' : ''], ['Temp. del equipo', p.temp ? p.temp + ' °C' : ''], ['Humedad', p.hum ? p.hum + ' %' : ''], ['Factor a 20 °C', a.kRaw == null ? '' : fmt(a.K, 2)]]);
    const cont = T.contactos ? '<div class="card k-' + e.c.cK + '"><div class="fila sep"><h2>Resistencia de contactos</h2>' + badge(e.c.cK, e.c.cTxt) + '</div><table class="t"><tr><th>Polo</th><th style="text-align:right">µΩ</th><th>Resultado</th></tr>' + e.c.polos.map((po) => '<tr><td>' + po.letra + '</td><td class="n">' + fmt(po.v, 1) + '</td><td>' + badge(po.k, po.txt) + '</td></tr>').join('') + '</table><p class="peq" style="margin:0">Corriente ' + p.corriente + ' A DC · desviación ' + (e.c.desv == null ? '—' : fmt(e.c.desv, 1) + ' %') + '. ' + esc(e.c.criterio) + '</p></div>' : '';
    const ais = '<div class="card k-' + a.aK + '"><div class="fila sep"><h2>Resistencia de aislamiento</h2>' + badge(a.aK, a.aTxt) + '</div><div class="scroll"><table class="t"><tr><th>Configuración</th><th>Tensión</th><th style="text-align:right">R 20 °C</th><th style="text-align:right">' + (a.piOn ? 'IP' : 'DAR') + '</th><th></th></tr>' + a.cfgs.map((c) => '<tr><td>' + esc(c.nombre) + '</td><td class="n">' + fmtV(c.volt) + '</td><td class="n">' + fmtR(c.R20) + '</td><td class="n">' + fmt(a.piOn ? c.pi : c.dar, 2) + '</td><td>' + badge(c.k, c.txt) + '</td></tr>').join('') + '</table></div></div>';
    return '<div class="hero" style="border-color:' + (e.gK === 'na' ? '#263241' : COL[e.gK] + '88') + ';box-shadow:' + (e.gK === 'na' ? 'none' : '0 0 36px ' + COL[e.gK] + '2a') + '">' + simbolo(p.tipo, e.gK, 64) + '<div><span class="mut">Resultado general</span><div class="g" style="color:' + (e.gK === 'na' ? '#A3B0BE' : COL[e.gK]) + '">' + esc(e.gTxt) + '</div></div></div>'
      + '<div class="card"><h2>Datos</h2><dl class="kv">' + datos.map((x) => '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1] || '—') + '</dd>').join('') + '</dl><button class="btn sec chico" data-a="ir" data-v="datos">Editar datos</button></div>'
      + cont + ais
      + '<div class="card"><h2>Normas aplicadas</h2><ul class="pasos">' + T.normas.map((n) => '<li><b style="color:var(--ink)">' + esc(n[0]) + '</b>: ' + esc(n[1]) + '</li>').join('') + '</ul></div>'
      + '<div class="card"><h2>Observaciones generales</h2><textarea class="tx" data-f="obsGeneral" placeholder="Conclusiones, recomendaciones, estado general del equipo…">' + esc(p.obsGeneral || '') + '</textarea></div>'
      + '<button class="btn ancho" data-a="ir" data-v="informe">Firmas y PDF</button>';
  };

  V.informe = () => {
    const p = S.p, aj = S.aj, e = evaluar(p);
    const gLogo = (g, k, tit) => { const L = aj.logos.filter((l) => l.g === g); return '<div class="card"><div class="fila sep"><h2>' + tit + '</h2>' + badge(p[k] ? 'ok' : 'na', p[k] ? 'Elegido' : 'Sin elegir') + '</div>' + (L.length ? '<div class="logos">' + L.map((l) => '<button class="logo' + (p[k] === l.id ? ' on' : '') + '" data-a="set" data-k="' + k + '" data-v="' + esc(l.id) + '"><img data-arch="' + esc(l.arch) + '" alt="Logo de ' + esc(l.nombre) + '"><span>' + esc(l.nombre) + '</span></button>').join('') + '</div>' : '<p class="mut" style="margin:0">No hay logos guardados.</p>') + '<button class="btn sec chico" data-a="irAj" data-v="logos">Administrar logos</button></div>'; };
    const rol = (k, tit) => { const sel = aj.firmantes.find((f) => f.id === p[k]); return '<div class="card"><div class="fila sep"><h2>' + tit + '</h2>' + badge(sel ? 'ok' : 'na', sel ? 'Lista' : 'Sin elegir') + '</div>' + (aj.firmantes.length ? '<div class="chips">' + aj.firmantes.map((f) => '<button class="chip' + (p[k] === f.id ? ' on' : '') + '" data-a="set" data-k="' + k + '" data-v="' + esc(f.id) + '">' + esc(f.nombre) + '</button>').join('') + '</div>' : '<p class="mut" style="margin:0">No hay firmantes guardados.</p>') + (sel ? '<div class="firma"><img data-arch="' + esc(sel.firma) + '" alt="Firma de ' + esc(sel.nombre) + '"></div><p class="peq" style="margin:0">' + esc([sel.nombre, sel.cargo, sel.mat].filter(Boolean).join(' · ')) + '</p>' : '') + '</div>'; };
    const inst = (clase, k, t) => { const x = aj.instrumentos.find((i) => i.id === p[k]); return '<dt>' + t + '</dt><dd>' + (x ? esc(x.nombre + (x.serie ? ' · ' + x.serie : '')) + '<br><span class="peq">' + (x.cert ? 'Certificado adjunto' : 'Sin certificado') + '</span>' : 'Sin elegir') + '</dd>'; };
    const nF = (p.fotos || []).length;
    const pdf = S.pdf && S.pdf.id === p.id ? '<div class="card k-ok"><h2>PDF listo</h2><p class="mut" style="margin:0">' + esc(S.pdf.nombre) + ' · ' + S.pdf.paginas + ' páginas</p><div class="fila envuelve"><button class="btn" style="flex:1" data-a="compartir">Compartir</button><button class="btn sec" style="flex:1" data-a="verPdf">Ver o descargar</button></div><div data-vivo="extraShare"></div></div>' : '';
    return '<div class="hero">' + simbolo(p.tipo, e.gK, 56) + '<div><span class="mut">Resultado general</span><div class="g" style="font-size:24px;color:' + (e.gK === 'na' ? '#A3B0BE' : COL[e.gK]) + '">' + esc(e.gTxt) + '</div></div></div>'
      + gLogo('emp', 'logoEmp', 'Logo de la empresa que ejecuta') + gLogo('cli', 'logoCli', 'Logo del cliente')
      + rol('realizo', 'Realizó') + rol('reviso', 'Revisó') + (aj.firmantes.length ? '' : '<button class="btn sec" data-a="irAj" data-v="firmantes">Agregar firmantes</button>')
      + '<div class="card"><h2>Lo que va en el PDF</h2><dl class="kv">' + (e.T.contactos ? inst('micro', 'instMicro', 'Micro-ohmímetro') : '') + inst('meg', 'instMeg', 'Megóhmetro') + '<dt>Fotos</dt><dd>' + (nF ? nF + (nF > 1 ? ' fotos anexas' : ' foto anexa') : 'Sin fotos') + '</dd></dl></div>'
      + pdf
      + '<button class="btn ancho" data-a="pdf" id="btnPdf">' + (pdf ? 'Volver a generar el PDF' : 'Generar PDF') + '</button>';
  };
  V.informe.vivo = { extraShare: () => '' };

  // Ajustes
  V.ajustes = () => {
    const aj = S.aj;
    if (!S.sub) {
      const it = (k, t, d) => '<button class="prueba" data-a="sub" data-v="' + k + '"><div class="txt"><b>' + t + '</b><span>' + d + '</span></div><span class="mut">›</span></button>';
      return it('empresa', 'Datos de la empresa', esc(aj.empresa.nombre || 'Nombre, NIT y numeración de informes'))
        + it('firmantes', 'Firmantes', aj.firmantes.length + (aj.firmantes.length === 1 ? ' firmante guardado' : ' firmantes guardados'))
        + it('logos', 'Logos', aj.logos.length + (aj.logos.length === 1 ? ' logo guardado' : ' logos guardados'))
        + it('instrumentos', 'Instrumentos y certificados', aj.instrumentos.length + (aj.instrumentos.length === 1 ? ' instrumento' : ' instrumentos') + ' con su certificado de calibración')
        + it('copia', 'Copia de seguridad', 'Guarda o recupera todas tus pruebas')
        + it('instalar', 'Instalar la app', 'Android e iPhone')
        + '<p class="peq">Todo se guarda solo en este celular. Haz una copia de seguridad de vez en cuando.</p>';
    }
    return (SUBV[S.sub] || (() => ''))();
  };
  const SUBV = {};
  SUBV.empresa = () => { const em = S.aj.empresa; const c = (l, k, o) => '<label class="campo' + (o && o.full ? ' full' : '') + '">' + l + '<input class="tx" data-aj="empresa.' + k + '" value="' + esc(em[k] || '') + '"' + (o && o.im ? ' inputmode="' + o.im + '"' : '') + ' autocomplete="off"></label>'; return '<div class="card"><h2>Empresa que ejecuta</h2><div class="grid2">' + c('Nombre', 'nombre', { full: true }) + c('NIT', 'nit') + c('Ciudad', 'ciudad') + c('Teléfono o correo', 'contacto', { full: true }) + '</div></div><div class="card"><h2>Numeración de informes</h2><div class="grid2">' + c('Prefijo', 'prefijo') + c('Siguiente número', 'consecutivo', { im: 'numeric' }) + '</div><p class="peq" style="margin:0">Cada prueba nueva toma el siguiente número, por ejemplo ' + esc(numInforme(true)) + '. Lo puedes cambiar en la prueba.</p></div>'; };
  SUBV.firmantes = () => {
    const L = S.aj.firmantes;
    return '<div class="lista">' + (L.length ? L.map((f) => '<div class="item"><img data-arch="' + esc(f.firma) + '" alt="Firma de ' + esc(f.nombre) + '" style="background:#F4F1EA"><div class="txt"><b>' + esc(f.nombre) + '</b><span>' + esc([f.cargo, f.mat].filter(Boolean).join(' · ')) + '</span></div><button class="icono" data-a="borrarAj" data-k="firmantes" data-v="' + esc(f.id) + '" aria-label="Borrar firmante">✕</button></div>').join('') : '<p class="mut">Todavía no hay firmantes.</p>') + '</div>'
      + '<div class="card"><h2>Agregar firmante</h2><div class="grid2"><label class="campo full">Nombre<input class="tx" id="nfNombre" autocomplete="off" autocapitalize="words"></label><label class="campo">Cargo<input class="tx" id="nfCargo" autocomplete="off"></label><label class="campo">Matrícula profesional<input class="tx" id="nfMat" autocomplete="off"></label></div><p class="campo" style="margin:0;font-size:13px;font-weight:600;color:var(--mut)">Firma con el dedo</p><canvas class="pad" id="pad" width="900" height="300"></canvas><div class="fila envuelve"><button class="btn sec chico" data-a="padBorrar">Borrar trazo</button><label class="subir" style="flex:1"><div><b>O subir imagen de la firma</b><span>PNG o JPG con fondo claro</span></div><input type="file" accept="image/*" id="firmaImg"></label></div><button class="btn" data-a="guardarFirmante">Guardar firmante</button></div>';
  };
  SUBV.logos = () => {
    const g = (k, t) => { const L = S.aj.logos.filter((l) => l.g === k); return '<div class="card"><h2>' + t + '</h2><div class="lista">' + (L.length ? L.map((l) => '<div class="item"><img data-arch="' + esc(l.arch) + '" alt="Logo de ' + esc(l.nombre) + '"><div class="txt"><input class="tx" data-lnom="' + esc(l.id) + '" value="' + esc(l.nombre) + '" aria-label="Nombre del logo"></div><button class="icono" data-a="borrarAj" data-k="logos" data-v="' + esc(l.id) + '" aria-label="Borrar logo">✕</button></div>').join('') : '<p class="mut" style="margin:0">Sin logos.</p>') + '</div><label class="subir"><div><b>Subir logo</b><span>PNG, JPG o SVG</span></div><input type="file" accept="image/*" data-logo="' + k + '"></label></div>'; };
    return g('emp', 'Empresas que ejecutan') + g('cli', 'Clientes');
  };
  SUBV.instrumentos = () => {
    const L = S.aj.instrumentos;
    return '<div class="lista">' + (L.length ? L.map((x) => '<div class="item"><div class="txt"><b>' + esc(x.nombre) + '</b><span>' + esc((x.clase === 'micro' ? 'Micro-ohmímetro' : 'Megóhmetro') + (x.serie ? ' · S/N ' + x.serie : '') + (x.fechaCal ? ' · calibrado ' + fechaTxt(x.fechaCal) : '')) + '</span><span>' + (x.cert ? 'Certificado: ' + esc(x.certNombre || 'adjunto') : 'Sin certificado') + '</span></div><button class="icono" data-a="borrarAj" data-k="instrumentos" data-v="' + esc(x.id) + '" aria-label="Borrar instrumento">✕</button></div>').join('') : '<p class="mut">Todavía no hay instrumentos.</p>') + '</div>'
      + '<div class="card"><h2>Agregar instrumento</h2><div class="chips" id="niClase"><button class="chip on" data-a="niClase" data-v="meg">Megóhmetro</button><button class="chip" data-a="niClase" data-v="micro">Micro-ohmímetro</button></div><div class="grid2"><label class="campo full">Marca y modelo<input class="tx" id="niNombre" placeholder="Ej. Megóhmetro 5 kV" autocomplete="off"></label><label class="campo">Serie<input class="tx" id="niSerie" autocomplete="off"></label><label class="campo">Fecha de calibración<input class="tx" type="date" id="niFecha"></label></div><label class="subir"><div><b id="niCertTxt">Adjuntar certificado de calibración</b><span>PDF, JPG o PNG · va anexo al informe</span></div><input type="file" accept="application/pdf,image/*" id="niCert"></label><button class="btn" data-a="guardarInstr">Guardar instrumento</button></div>';
  };
  SUBV.copia = () => '<div class="card"><h2>Guardar copia</h2><p class="mut" style="margin:0">Crea un archivo con todas las pruebas, fotos, firmas, logos y certificados. Guárdalo en Drive o envíalo a tu correo.</p><button class="btn" data-a="exportar">Crear copia de seguridad</button></div><div class="card"><h2>Recuperar copia</h2><p class="mut" style="margin:0">Abre un archivo de copia. Las pruebas que ya tengas con el mismo número se reemplazan.</p><label class="subir"><div><b>Elegir archivo de copia</b><span>Archivo .json creado por esta app</span></div><input type="file" accept=".json,application/json" id="importar"></label></div><div class="card"><h2>Espacio usado</h2><p class="mut" style="margin:0" data-vivo="espacio">Calculando…</p></div>';
  SUBV.copia.vivo = null;
  SUBV.instalar = () => '<div class="card"><h2>Android (Chrome)</h2>' + (S.instalar ? '<button class="btn" data-a="instalar">Instalar ahora</button>' : '') + '<ol class="pasos"><li>Abre la app en Chrome.</li><li>Toca el menú ⋮ y luego Instalar app o Agregar a la pantalla principal.</li><li>Queda con su ícono y funciona sin internet.</li></ol></div><div class="card"><h2>iPhone (Safari)</h2><ol class="pasos"><li>Abre la app en Safari.</li><li>Toca Compartir (el cuadro con la flecha).</li><li>Elige Agregar a inicio.</li></ol></div><p class="peq">' + (esStandalone() ? 'Ya estás usando la app instalada.' : 'Ahora la estás usando en el navegador.') + '</p>';
  const esStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  function numInforme(solo) { const em = S.aj.empresa; const n = parseInt(em.consecutivo, 10) || 1; const t = (em.prefijo || 'INF') + '-' + new Date().getFullYear() + '-' + String(n).padStart(3, '0'); if (!solo) { em.consecutivo = String(n + 1); guardarAj(); } return t; }

  // ---------- pintar ----------
  function render(mantenerScroll) {
    const y = window.scrollY;
    const [t, s] = (TITULOS[S.pantalla] || TITULOS.inicio)();
    $('#titulo').textContent = t; $('#subtitulo').textContent = s;
    $('#atras').hidden = S.pantalla === 'inicio';
    $('#ajustesBtn').hidden = S.pantalla !== 'inicio';
    const v = V[S.pantalla]; $('#vista').innerHTML = v();
    vivo(null, false, true);
    cargarImgs($('#vista'));
    if (S.pantalla === 'ajustes' && S.sub === 'firmantes') prepararPad();
    if (S.pantalla === 'ajustes' && S.sub === 'copia') espacio();
    if (mantenerScroll) window.scrollTo(0, y);
  }
  function regs() { return V[S.pantalla] || {}; }
  // Repinta solo las zonas que cambian con los datos
  function vivo(solo, sinAlerta, inicial) {
    const R = regs(); const vv = R.vivo || {}, cc = R.cls || {};
    $$('[data-vivo]').forEach((el) => { const k = el.dataset.vivo; if (solo && solo.indexOf(k) < 0) return; if (vv[k]) { const h = vv[k](); if (el.innerHTML !== h) el.innerHTML = h; } });
    if (!solo) $$('[data-vivo-cls]').forEach((el) => { const k = el.dataset.vivoCls; if (cc[k]) el.className = cc[k](); });
    if (!sinAlerta && S.p && ['contactos', 'aislamiento', 'datos'].indexOf(S.pantalla) >= 0) alertas(inicial);
  }
  function alertas(inicial) {
    const e = evaluar(S.p);
    const now = (e.T.contactos ? e.c.polos.filter((x) => x.k === 'bad').map((x) => 'polo ' + x.letra) : []).concat(e.a.cfgs.filter((c) => c.k === 'bad').map((c) => c.nombre));
    const nuevos = now.filter((x) => S.fallas.indexOf(x) < 0); S.fallas = now;
    if (nuevos.length && !inicial) { toast('Atención: ' + nuevos.join(', ') + (nuevos.length > 1 ? ' no cumplen' : ' no cumple') + ' la norma. Revisa antes de seguir.', 'bad', 5500); try { navigator.vibrate && navigator.vibrate(200); } catch (x) {} }
  }

  // ---------- firma con el dedo ----------
  let padHay = false;
  function prepararPad() {
    const c = $('#pad'); if (!c) return; padHay = false; const x = c.getContext('2d'); let dib = false;
    const pos = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
    c.onpointerdown = (e) => { dib = true; try { c.setPointerCapture(e.pointerId); } catch (z) {} x.lineWidth = 6; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#0B1220'; const p = pos(e); x.beginPath(); x.moveTo(p[0], p[1]); };
    c.onpointermove = (e) => { if (!dib) return; const p = pos(e); x.lineTo(p[0], p[1]); x.stroke(); padHay = true; };
    c.onpointerup = c.onpointercancel = () => { dib = false; };
  }
  function recortarFirma(c) {
    const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y += 2) for (let i = 0; i < c.width; i += 2) { if (d[(y * c.width + i) * 4 + 3] > 20) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    if (x1 <= x0) return null; const m = 12; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(c.width, x1 + m); y1 = Math.min(c.height, y1 + m);
    const o = document.createElement('canvas'); o.width = x1 - x0; o.height = y1 - y0; o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    return new Promise((ok) => o.toBlob(ok, 'image/png'));
  }

  // ---------- acciones ----------
  const A = {
    atras: () => { if (S.pushes > 0) history.back(); else atras(); },
    ir: (v) => { if (['datos', 'contactos', 'aislamiento', 'resumen', 'informe'].indexOf(v) >= 0 && !S.p) return; ir(v); },
    irAj: (v) => { ir('ajustes'); S.sub = v; render(); },
    sub: (v) => { empujar(); S.sub = v; render(); window.scrollTo(0, 0); },
    crear: (tipo) => {
      const ult = S.lista[0];
      const base = { logoEmp: (S.aj.logos.find((l) => l.g === 'emp') || {}).id, realizo: (S.aj.firmantes[0] || {}).id, reviso: (S.aj.firmantes[1] || S.aj.firmantes[0] || {}).id, instMicro: (S.aj.instrumentos.find((i) => i.clase === 'micro') || {}).id, instMeg: (S.aj.instrumentos.find((i) => i.clase === 'meg') || {}).id };
      if (ult) { base.logoEmp = ult.logoEmp || base.logoEmp; base.realizo = ult.realizo || base.realizo; base.reviso = ult.reviso || base.reviso; base.instMicro = ult.instMicro || base.instMicro; base.instMeg = ult.instMeg || base.instMeg; }
      S.p = pruebaNueva(tipo, base); S.p.numInforme = numInforme(); S.fallas = []; S.t = 0; S.pdf = null;
      S.lista.unshift(S.p); guardar(true); ir('datos', true);
    },
    abrir: (id) => { const p = S.lista.find((x) => x.id === id); if (!p) return; S.p = p; S.fallas = evaluarFallas(p); S.t = 0; S.pdf = null; ir('resumen'); },
    menuPrueba: (id) => {
      const p = S.lista.find((x) => x.id === id); if (!p) return;
      dialogo('<h2>' + esc(TIPOS[p.tipo].nombre + (p.bahia ? ' · ' + p.bahia : '')) + '</h2><p class="mut" style="margin:0">' + esc([p.numInforme, p.subest, fechaTxt(p.fecha)].filter(Boolean).join(' · ')) + '</p>', [
        { t: 'Duplicar', fn: () => duplicar(p) },
        { t: 'Eliminar', clase: 'peligro', fn: () => dialogo('<h2>¿Eliminar esta prueba?</h2><p class="mut" style="margin:0">Se borran sus lecturas y fotos de este celular. No se puede deshacer.</p>', [{ t: 'Cancelar' }, { t: 'Eliminar', clase: 'peligro', fn: () => eliminar(p) }]) },
        { t: 'Cerrar' }
      ]);
    },
    set: (v, el) => { S.p[el.dataset.k] = v; if (el.dataset.k === 'medio') S.p.cfg = S.p.cfg || 0; guardar(); render(true); },
    corr: (v) => { S.p.corriente = +v; guardar(); vivo(); },
    limFab: () => { const f = num(S.p.fabrica); if (f == null) return; S.p.limite = String(Math.round(f * 1.2 * 10) / 10).replace('.', ','); const i = $('[data-f="limite"]'); if (i) i.value = S.p.limite; guardar(); vivo(); },
    volt: (v) => { const cur = cfgActual(evaluar(S.p)); S.p.volt = S.p.volt || {}; S.p.volt[cur.i] = +v; guardar(); vivo(); },
    cfg: (v) => { pararT(); S.t = 0; S.p.cfg = +v; guardar(); S.diag = false; render(); window.scrollTo(0, 0); },
    ip: () => { pararT(); S.t = 0; S.p.ipExtra = !S.p.ipExtra; guardar(); render(true); },
    unidad: (u) => {
      if (S.p.unidad === u) return; const fac = u === 'GΩ' ? 1 / 1000 : 1000;
      Object.keys(S.p.lect || {}).forEach((k) => { const o = S.p.lect[k]; Object.keys(o).forEach((f) => { const n = num(o[f]); if (n != null) o[f] = fmt(n * fac, 3).replace(/\./g, ''); }); });
      S.p.unidad = u; guardar(); render(true);
    },
    diag: () => { S.diag = !S.diag; render(true); },
    reloj: reloj,
    relojCero: () => { pararT(); S.t = 0; vivo(); },
    quitarFoto: (id) => { const f = S.p.fotos.find((x) => x.id === id); S.p.fotos = S.p.fotos.filter((x) => x.id !== id); if (f) DB.del('archivos', f.arch); guardar(true); render(true); },
    pdf: () => generar(),
    compartir: () => compartir(),
    verPdf: () => verPdf(),
    instalar: () => { const ev = S.instalar; if (!ev) return; ev.prompt(); ev.userChoice.finally(() => { S.instalar = null; render(true); }); },
    borrarAj: (id, el) => {
      const k = el.dataset.k; const item = S.aj[k].find((x) => x.id === id); if (!item) return;
      dialogo('<h2>¿Borrar?</h2><p class="mut" style="margin:0">' + esc(item.nombre) + ' se borra de los ajustes. Los informes ya generados no cambian.</p>', [{ t: 'Cancelar' }, { t: 'Borrar', clase: 'peligro', fn: () => { S.aj[k] = S.aj[k].filter((x) => x.id !== id); [item.firma, item.arch, item.cert].forEach((a) => a && DB.del('archivos', a)); guardarAj().then(() => render(true)); } }]);
    },
    padBorrar: () => { const c = $('#pad'); if (c) { c.getContext('2d').clearRect(0, 0, c.width, c.height); padHay = false; } },
    guardarFirmante: () => {
      const nombre = $('#nfNombre').value.trim(); if (!nombre) { toast('Escribe el nombre del firmante.', 'warn'); return; }
      const archivoImg = $('#firmaImg').files[0];
      const pFirma = archivoImg ? reducir(archivoImg, 900, 'image/png') : (padHay ? recortarFirma($('#pad')) : Promise.resolve(null));
      pFirma.then((b) => { if (!b) { toast('Firma en el recuadro o sube la imagen de la firma.', 'warn'); return; } return DB.guardarArchivo(b, 'firma.png').then((id) => { S.aj.firmantes.push({ id: 'f' + Date.now().toString(36), nombre: nombre, cargo: $('#nfCargo').value.trim(), mat: $('#nfMat').value.trim(), firma: id }); return guardarAj(); }).then(() => { toast('Firmante guardado. Ya lo puedes elegir en el informe.'); render(); }); }).catch(() => toast('No se pudo guardar la firma.', 'bad'));
    },
    niClase: (v) => { $$('#niClase .chip').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); },
    guardarInstr: () => {
      const nombre = $('#niNombre').value.trim(); if (!nombre) { toast('Escribe la marca y el modelo del instrumento.', 'warn'); return; }
      const clase = ($('#niClase .chip.on') || {}).dataset ? $('#niClase .chip.on').dataset.v : 'meg';
      const f = $('#niCert').files[0];
      const pc = f ? (f.type === 'application/pdf' ? Promise.resolve(f) : reducir(f, 2000, 'image/jpeg', 0.85)).then((b) => DB.guardarArchivo(b, f.name, { pdf: f.type === 'application/pdf' })) : Promise.resolve(null);
      pc.then((cert) => { S.aj.instrumentos.push({ id: 'i' + Date.now().toString(36), clase: clase, nombre: nombre, serie: $('#niSerie').value.trim(), fechaCal: $('#niFecha').value, cert: cert, certNombre: f ? f.name : '' }); return guardarAj(); }).then(() => { toast('Instrumento guardado.'); render(); }).catch(() => toast('No se pudo guardar el certificado.', 'bad'));
    },
    exportar: () => exportar()
  };
  function evaluarFallas(p) { const e = evaluar(p); return (e.T.contactos ? e.c.polos.filter((x) => x.k === 'bad').map((x) => 'polo ' + x.letra) : []).concat(e.a.cfgs.filter((c) => c.k === 'bad').map((c) => c.nombre)); }
  function duplicar(p) {
    const n = JSON.parse(JSON.stringify(p)); n.id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); n.creado = n.actualizado = Date.now(); n.fecha = hoy(); n.numInforme = numInforme(); n.cl = ['', '', '']; n.lect = {}; n.fotos = []; n.bahia = n.bahia ? n.bahia + ' (copia)' : ''; n.cfg = 0; n.obsAisl = ''; n.obsGeneral = '';
    DB.put('pruebas', n).then(() => { S.lista.unshift(n); toast('Prueba duplicada con los datos de placa y sitio, sin lecturas ni fotos.'); render(true); });
  }
  function eliminar(p) { (p.fotos || []).forEach((f) => DB.del('archivos', f.arch)); DB.del('pruebas', p.id).then(() => { S.lista = S.lista.filter((x) => x.id !== p.id); if (S.p && S.p.id === p.id) S.p = null; toast('Prueba eliminada.'); render(true); }); }

  // ---------- PDF y compartir ----------
  function nombrePdf() { const p = S.p; return ['Informe', p.numInforme, TIPOS[p.tipo].corto, p.bahia].filter(Boolean).join(' ').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '_') + '.pdf'; }
  function generar() {
    const b = $('#btnPdf'); if (b) { b.disabled = true; b.textContent = 'Armando el PDF…'; }
    PDF.generar(S.p, S.aj, (t) => { if (b) b.textContent = t; }).then((r) => {
      if (S.pdf && S.pdf.url) URL.revokeObjectURL(S.pdf.url);
      S.pdf = { id: S.p.id, blob: r.blob, paginas: r.paginas, nombre: nombrePdf(), url: URL.createObjectURL(r.blob) };
      render(true); toast('PDF listo: ' + r.paginas + ' páginas.' + (r.avisos.length ? ' ' + r.avisos.join(' ') : ''), r.avisos.length ? 'warn' : '', 6000);
    }).catch((err) => { console.error(err); toast('No se pudo armar el PDF: ' + (err && err.message ? err.message : 'error'), 'bad', 7000); if (b) { b.disabled = false; b.textContent = 'Generar PDF'; } });
  }
  function textoCompartir() { const p = S.p, e = evaluar(p); return 'Informe de pruebas de ' + nombreEquipo() + (p.subest ? ' en ' + p.subest : '') + (p.fecha ? ', del ' + fechaTxt(p.fecha) : '') + '. ' + (e.T.contactos ? 'Contactos: ' + e.c.cTxt + '. ' : '') + 'Aislamiento: ' + e.a.aTxt + '. Resultado general: ' + e.gTxt + '.'; }
  function compartir() {
    if (!S.pdf) return; const file = new File([S.pdf.blob], S.pdf.nombre, { type: 'application/pdf' });
    const titulo = 'Informe ' + (S.p.numInforme || '') + ' · ' + nombreEquipo();
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: titulo, text: textoCompartir() }).catch((e) => { if (e && e.name !== 'AbortError') alternativas(); }); return; }
    } catch (e) {}
    alternativas();
  }
  function alternativas() {
    const t = encodeURIComponent(textoCompartir()), s = encodeURIComponent('Informe ' + (S.p.numInforme || '') + ' · ' + nombreEquipo());
    const el = $('[data-vivo="extraShare"]');
    if (el) el.innerHTML = '<div class="alerta info">Este navegador no deja adjuntar el PDF directamente. Descárgalo con Ver o descargar y adjúntalo en el mensaje.</div><div class="fila envuelve"><a class="btn sec" style="flex:1" href="https://wa.me/?text=' + t + '" target="_blank" rel="noopener">WhatsApp</a><a class="btn sec" style="flex:1" href="mailto:?subject=' + s + '&body=' + t + '">Correo</a></div>';
  }
  function verPdf() {
    if (!S.pdf) return;
    // Dentro de claude.ai se usa la descarga del visor
    if (window.claude && window.claude.use) {
      window.claude.use('downloads').then((d) => { if (!d) { abrirUrl(); return; } return d.save({ filename: S.pdf.nombre, data: S.pdf.blob }); }).catch(() => abrirUrl());
      return;
    }
    abrirUrl();
  }
  function abrirUrl() {
    const a = document.createElement('a'); a.href = S.pdf.url; a.target = '_blank'; a.rel = 'noopener';
    if (!/iPhone|iPad|Android/i.test(navigator.userAgent)) a.download = S.pdf.nombre;
    document.body.appendChild(a); a.click(); a.remove();
  }

  // ---------- copia de seguridad ----------
  const aB64 = (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
  function exportar() {
    toast('Preparando la copia…');
    Promise.all([DB.all('pruebas'), DB.all('archivos'), DB.ajustes()]).then(([pr, ar, aj]) => Promise.all(ar.map((a) => aB64(a.blob).then((d) => ({ id: a.id, nombre: a.nombre, tipo: a.tipo, pdf: !!a.pdf, data: d })))).then((arch) => ({ app: 'pruebas-electricas', version: 1, fecha: new Date().toISOString(), pruebas: pr, archivos: arch, ajustes: aj })))
      .then((obj) => {
        const blob = new Blob([JSON.stringify(obj)], { type: 'application/json' }); const nombre = 'copia-pruebas-' + hoy() + '.json';
        const file = new File([blob], nombre, { type: 'application/json' });
        try { if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: 'Copia de pruebas' }).catch(() => {}); return; } } catch (e) {}
        if (window.claude && window.claude.use) { window.claude.use('downloads').then((d) => d && d.save({ filename: nombre, data: blob })).catch(() => {}); return; }
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
      }).catch(() => toast('No se pudo crear la copia.', 'bad'));
  }
  function importar(file) {
    const r = new FileReader();
    r.onload = () => {
      let obj; try { obj = JSON.parse(r.result); } catch (e) { toast('El archivo no es una copia válida.', 'bad'); return; }
      if (!obj || obj.app !== 'pruebas-electricas') { toast('El archivo no es una copia de esta app.', 'bad'); return; }
      const deB64 = (d) => fetch(d).then((x) => x.blob()).catch(() => { const [h, b] = d.split(','); const bin = atob(b); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: (h.match(/data:([^;]+)/) || [])[1] || '' }); });
      Promise.all((obj.archivos || []).map((a) => deB64(a.data).then((b) => DB.put('archivos', { id: a.id, nombre: a.nombre, tipo: a.tipo, pdf: a.pdf, blob: b }))))
        .then(() => Promise.all((obj.pruebas || []).map((p) => DB.put('pruebas', p))))
        .then(() => { if (obj.ajustes) { const a = obj.ajustes; ['firmantes', 'logos', 'instrumentos', 'marcasExtra'].forEach((k) => { const ids = new Set((S.aj[k] || []).map((x) => x.id || x)); (a[k] || []).forEach((x) => { if (!ids.has(x.id || x)) S.aj[k].push(x); }); }); if (!S.aj.empresa.nombre && a.empresa) S.aj.empresa = a.empresa; return guardarAj(); } })
        .then(() => DB.all('pruebas')).then((L) => { S.lista = L.sort((a, b) => b.actualizado - a.actualizado); toast('Copia recuperada: ' + (obj.pruebas || []).length + ' pruebas.'); render(true); })
        .catch(() => toast('No se pudo recuperar la copia.', 'bad'));
    };
    r.readAsText(file);
  }
  function espacio() { const el = $('[data-vivo="espacio"]'); if (!el) return; if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then((e) => { el.textContent = (e.usage / 1048576).toFixed(1) + ' MB usados de ' + (e.quota / 1048576 / 1024).toFixed(1) + ' GB disponibles.'; }).catch(() => { el.textContent = 'No disponible en este navegador.'; }); else el.textContent = 'No disponible en este navegador.'; }

  // ---------- eventos ----------
  document.addEventListener('click', (e) => {
    const s = e.target.closest('[data-sug]');
    if (s) { const id = s.dataset.sug; S.p.placa = S.p.placa || {}; S.p.placa[id] = s.dataset.v; const i = $('[data-f="placa.' + id + '"]'); if (i) i.value = s.dataset.v; $('#sg-' + id).hidden = true; guardar(); if (id === 'marca') recordarMarca(); if (id === 'kv' || id === 'nucleos') { /* recalcula */ } vivo(); const m = $('[data-lista="modelo"]'); if (id === 'marca' && m) m.focus(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    const fn = A[b.dataset.a]; if (fn) { e.preventDefault(); fn(b.dataset.v, b); }
  });
  document.addEventListener('pointerdown', (e) => { if (e.target.closest('[data-sug]')) e.preventDefault(); });
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.f && S.p) { setP(S.p, el.dataset.f, el.value); if (el.dataset.lista) pintarSugs(el.dataset.lista, true); guardar(); vivo(); return; }
    if (el.dataset.x === 'busq') { S.busq = el.value; vivo(['lista']); return; }
    if (el.dataset.fnom && S.p) { const f = S.p.fotos.find((x) => x.id === el.dataset.fnom); if (f) { f.nombre = el.value; guardar(); } return; }
    if (el.dataset.aj) { setP(S.aj, el.dataset.aj, el.value); clearTimeout(el._t); el._t = setTimeout(guardarAj, 500); return; }
    if (el.dataset.lnom) { const l = S.aj.logos.find((x) => x.id === el.dataset.lnom); if (l) { l.nombre = el.value; clearTimeout(el._t); el._t = setTimeout(guardarAj, 500); } }
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.foto) { agregarFotos(el); return; }
    if (el.dataset.logo) { const f = el.files[0]; if (!f) return; reducir(f, 800, 'image/png').then((b) => DB.guardarArchivo(b, f.name)).then((id) => { S.aj.logos.push({ id: 'l' + Date.now().toString(36), g: el.dataset.logo, nombre: (f.name || 'Logo').replace(/\.[^.]+$/, '').slice(0, 40), arch: id }); return guardarAj(); }).then(() => { toast('Logo guardado.'); render(true); }).catch(() => toast('No se pudo leer el logo.', 'bad')); return; }
    if (el.id === 'niCert') { const f = el.files[0]; $('#niCertTxt').textContent = f ? f.name : 'Adjuntar certificado de calibración'; return; }
    if (el.id === 'firmaImg') { const f = el.files[0]; if (f) toast('Imagen de firma lista. Toca Guardar firmante.'); return; }
    if (el.id === 'importar') { const f = el.files[0]; if (f) importar(f); return; }
    if (el.dataset.f === 'placa.nucleos' || el.dataset.f === 'placa.kv') render(true);
  });
  document.addEventListener('focusin', (e) => { const el = e.target; if (el.dataset && el.dataset.lista) pintarSugs(el.dataset.lista, false); });
  document.addEventListener('focusout', (e) => { const el = e.target; if (el.dataset && el.dataset.lista) { setTimeout(() => { const box = $('#sg-' + el.dataset.lista); if (box && document.activeElement !== el) box.hidden = true; }, 150); if (el.dataset.lista === 'marca') recordarMarca(); } });
  // Enter pasa al siguiente campo
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return; const el = e.target; if (!el || el.tagName !== 'INPUT' || el.type === 'file') return;
    e.preventDefault();
    const todos = $$('#vista input, #vista textarea').filter((x) => x === el || (!x.disabled && !x.readOnly && x.offsetParent !== null && x.type !== 'file' && x.type !== 'date'));
    const i = todos.indexOf(el); if (i >= 0 && i < todos.length - 1) { todos[i + 1].focus(); try { todos[i + 1].select(); } catch (z) {} } else el.blur();
  });
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.instalar = e; if (S.pantalla === 'inicio' || S.sub === 'instalar') render(true); });
  window.addEventListener('pagehide', () => { if (S.p) guardar(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.p) guardar(true); });
  window.addEventListener('popstate', () => { if (S.pushes > 0) S.pushes--; if (S.hist.length) atras(); });

  // ---------- arranque ----------
  // Si la página se recarga, vuelve a la misma pantalla (los datos ya están guardados)
  const arrancar = (d) => Promise.all([DB.listo(), DB.ajustes(), DB.all('pruebas')]).then(([ok, aj, L]) => {
    S.aj = aj; S.lista = (L || []).sort((a, b) => b.actualizado - a.actualizado);
    if (!S.aj.empresa.consecutivo) S.aj.empresa.consecutivo = '1';
    d = d || {};
    if (d.id) S.p = S.lista.find((x) => x.id === d.id) || null;
    if (d.pantalla && V[d.pantalla] && (S.p || ['inicio', 'tipo', 'ajustes'].indexOf(d.pantalla) >= 0)) { S.pantalla = d.pantalla; S.sub = d.sub || null; if (S.pantalla !== 'inicio') S.hist = [['inicio', null]]; }
    render(); DB.persistir();
  }).catch((e) => { console.error(e); $('#vista').innerHTML = '<div class="alerta bad">No se pudo abrir la app en este navegador.</div>'; });
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ pantalla: S.pantalla, id: S.p ? S.p.id : null, sub: S.sub }));
  if (hot && hot.ready) hot.ready(arrancar); else arrancar((hot && hot.data) || {});

  if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude\.ai|claudeusercontent|claude\.site/.test(location.hostname)) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }
})();
