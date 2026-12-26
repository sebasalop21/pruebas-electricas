/* Datos de referencia, normas y cálculos de las pruebas.
   Este archivo no toca la pantalla: lo usan la app y el generador del PDF. */
(function (G) {
  'use strict';

  // ANSI/NETA ATS-2025 Tabla 100.1 (equipos de maniobra): [kV máx, V de prueba, MΩ mínimo]
  const TABLA1 = [[0.25, 500, 25], [0.6, 1000, 100], [1, 1000, 100], [2.5, 1000, 500], [5, 2500, 1000], [8, 2500, 2000], [15, 2500, 5000], [25, 5000, 20000], [1e9, 15000, 100000]];
  // ANSI/NETA ATS-2025 Tabla 100.5 (transformadores): [kV máx, V de prueba, MΩ aceite, MΩ seco]
  const TABLA5 = [[0.6, 1000, 100, 500], [5, 2500, 1000, 5000], [1e9, 5000, 5000, 25000]];
  // ANSI/NETA ATS-2025 Tabla 100.14: [°C, factor aceite, factor sólido] para llevar a 20 °C
  const T14 = [[-10, 0.125, 0.25], [-5, 0.18, 0.32], [0, 0.25, 0.40], [5, 0.36, 0.50], [10, 0.50, 0.63], [15, 0.75, 0.81], [20, 1, 1], [25, 1.40, 1.25], [30, 1.98, 1.58], [35, 2.80, 2.00], [40, 3.95, 2.50], [45, 5.60, 3.15], [50, 7.85, 3.98], [55, 11.20, 5.00], [60, 15.85, 6.30], [65, 22.40, 7.90], [70, 31.75, 10.00], [75, 44.70, 12.60], [80, 63.50, 15.80]];

  const CFG_SW = [['Polo A abierto', 'Entrada contra salida, polo A', 'eq'], ['Polo B abierto', 'Entrada contra salida, polo B', 'eq'], ['Polo C abierto', 'Entrada contra salida, polo C', 'eq'], ['Fase A–tierra', 'Cerrado, A contra tierra, B y C a tierra', 'eq'], ['Fase B–tierra', 'Cerrado, B contra tierra, A y C a tierra', 'eq'], ['Fase C–tierra', 'Cerrado, C contra tierra, A y B a tierra', 'eq'], ['Fases A–B', 'Cerrado, A contra B', 'eq'], ['Fases B–C', 'Cerrado, B contra C', 'eq'], ['Fases C–A', 'Cerrado, C contra A', 'eq']];

  const TIPOS = {
    interruptor: {
      nombre: 'Interruptor de potencia', corto: 'Interruptor', sub: 'Contactos y aislamiento', contactos: true, pi: false, solo1: true, tabla: 1,
      placa: [['marca', 'Marca', 'Escribe y elige'], ['modelo', 'Modelo', ''], ['serie', 'Serie', ''], ['kv', 'Tensión nominal (kV)', 'Ej. 13,8'], ['in', 'Corriente nominal (A)', 'Ej. 1250'], ['medio', 'Medio de extinción', 'SF6, vacío']],
      cfg: CFG_SW,
      normas: [['IEC 62271-100 y 62271-1', 'Interruptores: resistencia del circuito principal (máx. 1,2 veces el valor de fábrica)'], ['ANSI/NETA ATS-2025', 'Desviación entre polos ≤ 50 %, mínimos de la Tabla 100.1 y corrección a 20 °C de la Tabla 100.14'], ['IEEE 43-2013', 'Prueba por encima del punto de rocío']]
    },
    seccionador: {
      nombre: 'Seccionador', corto: 'Seccionador', sub: 'Contactos y aislamiento', contactos: true, pi: false, solo1: true, tabla: 1,
      placa: [['marca', 'Marca', 'Escribe y elige'], ['modelo', 'Modelo', ''], ['serie', 'Serie', ''], ['kv', 'Tensión nominal (kV)', 'Ej. 13,8'], ['in', 'Corriente nominal (A)', 'Ej. 630'], ['mando', 'Tipo de mando', 'Manual, motor']],
      cfg: CFG_SW,
      normas: [['IEC 62271-102 y 62271-1', 'Seccionadores: resistencia del circuito principal'], ['ANSI/NETA ATS-2025', 'Desviación entre polos ≤ 50 %, mínimos de la Tabla 100.1 y corrección a 20 °C de la Tabla 100.14'], ['IEEE 43-2013', 'Prueba por encima del punto de rocío']]
    },
    trafo: {
      nombre: 'Transformador de potencia', corto: 'Transformador', sub: 'Aislamiento con IP y DAR', contactos: false, pi: true, tabla: 5,
      placa: [['marca', 'Marca', 'Escribe y elige'], ['serie', 'Serie', ''], ['mva', 'Potencia (MVA)', 'Ej. 25'], ['kvat', 'Tensión AT (kV)', 'Ej. 115'], ['kvbt', 'Tensión BT (kV)', 'Ej. 34,5'], ['grupo', 'Grupo de conexión', 'Ej. YNd11']],
      cfg: [['AT–BT', 'Alta contra baja, tierra a guarda', 'at'], ['AT–tierra', 'Alta contra tierra, baja a guarda', 'at'], ['BT–tierra', 'Baja contra tierra, alta a guarda', 'bt']],
      normas: [['IEEE C57.152-2013', 'Guía de pruebas de campo a transformadores'], ['ANSI/NETA ATS-2025', 'Mínimos de la Tabla 100.5 y corrección a 20 °C (Tabla 100.14)'], ['IEEE 43-2013', 'IP, DAR y prueba por encima del punto de rocío']]
    },
    tp: {
      nombre: 'Transformador de potencial', corto: 'TP', sub: 'Aislamiento con IP y DAR', contactos: false, pi: true, tabla: 5,
      placa: [['marca', 'Marca', 'Escribe y elige'], ['serie', 'Serie', ''], ['rel', 'Relación (V/V)', 'Ej. 13800/120'], ['kv', 'Tensión primaria (kV)', 'Ej. 13,8'], ['clase', 'Clase de precisión', 'Ej. 0,2'], ['burden', 'Burden (VA)', 'Ej. 50']],
      cfg: [['Primario–tierra', 'Primario contra tierra, secundarios a tierra', 'prim'], ['Primario–secundarios', 'Primario contra secundarios', 'prim'], ['Secundarios–tierra', 'Secundarios contra tierra', 'sec']],
      normas: [['IEC 61869-1 y 61869-3', 'Transformadores de tensión'], ['ANSI/NETA ATS-2025', 'Sección 7.10, mínimos de la Tabla 100.5 y corrección a 20 °C de la Tabla 100.14'], ['IEEE 43-2013', 'IP, DAR y prueba por encima del punto de rocío']]
    },
    tc: {
      nombre: 'Transformador de corriente', corto: 'TC', sub: 'Aislamiento con IP y DAR', contactos: false, pi: true, tabla: 5,
      placa: [['marca', 'Marca', 'Escribe y elige'], ['serie', 'Serie', ''], ['rel', 'Relación (A/A)', 'Ej. 600/5'], ['kv', 'Tensión del sistema (kV)', 'Ej. 13,8'], ['nucleos', 'Núcleos', 'Ej. 2'], ['clase', 'Clase', 'Ej. 5P20']],
      cfg: null, // se arma con el número de núcleos
      normas: [['IEC 61869-1 y 61869-2', 'Transformadores de corriente'], ['ANSI/NETA ATS-2025', 'Sección 7.10, mínimos de la Tabla 100.5 y corrección a 20 °C de la Tabla 100.14'], ['IEEE 43-2013', 'IP, DAR y prueba por encima del punto de rocío']]
    }
  };

  // Tensiones nominales normalizadas (kV): IEC 60038, ANSI C84.1 y NTC 1340 / RETIE
  const TENSIONES_KV = ['0,12', '0,127', '0,208', '0,22', '0,23', '0,24', '0,254', '0,277', '0,38', '0,4', '0,44', '0,46', '0,48', '0,6', '0,69', '2,4', '3,3', '4,16', '6,6', '7,62', '11', '12', '13,2', '13,8', '20', '22', '24', '25', '33', '34,5', '44', '46', '57,5', '66', '69', '110', '115', '132', '138', '150', '220', '230', '345', '400', '500', '765'];
  // Grupos de conexión: IEC 60076-1, IEEE C57.12.00, NTC 2482 / NTC 3445
  const GRUPOS = ['Dyn1', 'Dyn5', 'Dyn7', 'Dyn11', 'Dy1', 'Dy5', 'Dy11', 'Dd0', 'Dd6', 'Dz0', 'Dzn0', 'Dz6', 'Yy0', 'Yyn0', 'YNyn0', 'Yy6', 'YNd1', 'YNd5', 'YNd11', 'Yd1', 'Yd5', 'Yd11', 'Yzn1', 'Yzn5', 'Yzn11', 'YNyn0d1', 'YNyn0d11', 'YNa0d1', 'YNa0d11', 'Ii0', 'Ii6'];
  // Corrientes nominales normalizadas (A): IEC 62271-1 (serie R10) y ANSI C37.06
  const CORRIENTES = ['400', '630', '800', '1200', '1250', '1600', '2000', '2500', '3000', '3150', '4000', '5000', '6300'];
  const MOD_ABB = ['VD4', 'VM1', 'HD4', 'eVD4', 'LTB', 'HPL', 'EDF'];
  const MOD_SIE = ['3AH5', '3AH3', '3AE1', 'SION', '3AP1', '3AP2'];
  const MOD_GE = ['GL107', 'GL309', 'GL312', 'GL314', 'FXT'];
  const MODELOS = { abb: MOD_ABB, hitachienergy: ['LTB', 'HPL', 'EDF'], siemens: MOD_SIE, siemensenergy: MOD_SIE, schneiderelectric: ['Evolis', 'SF1', 'SF2', 'LF', 'HVX'], gevernova: MOD_GE, alstom: MOD_GE, areva: MOD_GE, eaton: ['W-VACi', 'VCP-W', 'W-VAC'], tavridaelectric: ['ISM15', 'ISM25'] };
  const MANDOS = ['Manual', 'Motor'];
  const MEDIOS = ['SF6', 'Vacío', 'Aceite', 'Pequeño volumen de aceite', 'Aire', 'Aire comprimido', 'Soplo magnético', 'Aire seco', 'Mezcla g³'];
  const MARCAS_TIPO = {
    interruptor: ['ABB', 'Siemens', 'Siemens Energy', 'Schneider Electric', 'GE Vernova', 'Alstom', 'Areva', 'Hitachi Energy', 'Mitsubishi Electric', 'Toshiba', 'Eaton', 'Hyundai Electric', 'Hyosung', 'LS Electric', 'Tavrida Electric', 'CG Power', 'Efacec', 'Meidensha', 'Lucy Electric', 'Noja Power'],
    seccionador: ['ABB', 'Siemens', 'Siemens Energy', 'Schneider Electric', 'GE Vernova', 'Alstom', 'Hitachi Energy', 'Coelme', 'Hapam', 'Mesa', 'Ruhrtal', 'Lucy Electric', 'Efacec', 'CG Power'],
    trafo: ['ABB', 'Hitachi Energy', 'Siemens', 'Siemens Energy', 'GE Vernova', 'WEG', 'Magnetron', 'Rymel', 'Schneider Electric', 'Eaton', 'Hyundai Electric', 'Hyosung', 'Toshiba', 'Mitsubishi Electric', 'CG Power', 'Efacec', 'SGB-SMIT', 'Tamini', 'TBEA', 'Koncar'],
    tp: ['Arteche', 'Trench', 'Pfiffner', 'Ritz', 'ABB', 'Hitachi Energy', 'Siemens', 'GE Vernova', 'Koncar', 'Emek', 'Schneider Electric', 'CG Power'],
    tc: ['Arteche', 'Trench', 'Pfiffner', 'Ritz', 'ABB', 'Hitachi Energy', 'Siemens', 'GE Vernova', 'Koncar', 'Emek', 'Schneider Electric', 'CG Power']
  };
  const MARCAS = ['ABB', 'Arteche', 'CG Power', 'Eaton', 'Efacec', 'GE Vernova', 'Hitachi Energy', 'Hyosung', 'Hyundai Electric', 'Lucy Electric', 'Magnetron', 'Mitsubishi Electric', 'Pfiffner', 'Ritz', 'Schneider Electric', 'Siemens', 'Siemens Energy', 'Tavrida Electric', 'Toshiba', 'Trench', 'WEG'];

  const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  const num = (v) => { if (v == null) return null; const s = String(v).trim().replace(/\s/g, '').replace(',', '.'); if (s === '') return null; const n = parseFloat(s); return isNaN(n) ? null : n; };
  const fmt = (n, d) => n == null || isNaN(n) ? '—' : n.toLocaleString('es-CO', { maximumFractionDigits: d == null ? 2 : d });
  const fmtR = (mo) => mo == null ? '—' : (mo >= 1000 ? fmt(mo / 1000, 2) + ' GΩ' : fmt(mo, 1) + ' MΩ');
  const fmtV = (v) => v >= 1000 ? fmt(v / 1000, 1) + ' kV' : v + ' V';
  const fmtT = (t) => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  const classDar = (d) => d == null ? ['na', 'Sin dato'] : d < 1 ? ['bad', 'Malo'] : d < 1.25 ? ['warn', 'Dudoso'] : d <= 1.6 ? ['ok', 'Bueno'] : ['ok', 'Excelente'];
  const classPi = (p) => p == null ? ['na', 'Sin dato'] : p < 1 ? ['bad', 'Peligroso'] : p < 2 ? ['warn', 'Dudoso'] : p <= 4 ? ['ok', 'Bueno'] : ['ok', 'Excelente'];
  const factor20 = (t, aceite) => {
    if (t == null) return null; const col = aceite ? 1 : 2;
    if (t <= T14[0][0]) return T14[0][col]; if (t >= T14[T14.length - 1][0]) return T14[T14.length - 1][col];
    for (let i = 0; i < T14.length - 1; i++) { const a = T14[i], b = T14[i + 1]; if (t >= a[0] && t <= b[0]) { const r = (t - a[0]) / (b[0] - a[0]); return a[col] * Math.pow(b[col] / a[col], r); } }
    return 1;
  };
  // Punto de rocío (fórmula de Magnus)
  const rocio = (ta, rh) => { if (ta == null || rh == null || rh <= 0) return null; const g = Math.log(Math.min(rh, 100) / 100) + 17.62 * ta / (243.12 + ta); return 243.12 * g / (17.62 - g); };
  const hoy = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  function cfgDe(p) {
    const T = TIPOS[p.tipo];
    if (p.tipo !== 'tc') return T.cfg;
    const nN = Math.max(1, Math.min(6, parseInt((p.placa || {}).nucleos, 10) || 2));
    const out = [['Primario–secundarios', 'Primario contra secundarios y tierra', 'prim']];
    for (let k = 1; k <= nN; k++) out.push(['Núcleo ' + k + '–tierra', 'Secundario ' + k + ' contra tierra', 'sec']);
    for (let k = 1; k < nN; k++) out.push(['Núcleo ' + k + '–núcleo ' + (k + 1), 'Entre secundarios ' + k + ' y ' + (k + 1), 'sec']);
    return out;
  }

  // Conexión del megóhmetro para cada configuración: [L, E, G, nota]
  function conexion(tipo, nm) {
    let m;
    if ((m = nm.match(/^Polo ([ABC]) abierto$/))) return ['Entrada polo ' + m[1], 'Salida polo ' + m[1], '', 'Equipo abierto. Los otros polos y la estructura a tierra.'];
    if ((m = nm.match(/^Fase ([ABC])–tierra$/))) return ['Fase ' + m[1], 'Tierra (estructura)', '', 'Equipo cerrado. Las otras dos fases a tierra.'];
    if ((m = nm.match(/^Fases ([ABC])–([ABC])$/))) return ['Fase ' + m[1], 'Fase ' + m[2], '', 'Equipo cerrado. La fase restante a tierra.'];
    if (nm === 'AT–BT') return ['Bornes AT (puente)', 'Bornes BT (puente)', 'Tanque (tierra)', 'Puentea los bornes de cada devanado y desconecta los neutros de tierra.'];
    if (nm === 'AT–tierra') return ['Bornes AT (puente)', 'Tanque (tierra)', 'Bornes BT (puente)', 'Puentea los bornes de cada devanado y desconecta los neutros de tierra.'];
    if (nm === 'BT–tierra') return ['Bornes BT (puente)', 'Tanque (tierra)', 'Bornes AT (puente)', 'Puentea los bornes de cada devanado y desconecta los neutros de tierra.'];
    if (nm === 'Primario–tierra') return ['Primario (puente)', 'Tierra', '', 'Secundarios puenteados y a tierra.'];
    if (nm === 'Primario–secundarios' && tipo === 'tp') return ['Primario (puente)', 'Secundarios (puente)', 'Tierra (tanque)', 'Secundarios puenteados entre sí.'];
    if (nm === 'Primario–secundarios') return ['Primario (puente)', 'Secundarios y tierra', '', 'Todos los secundarios puenteados y a tierra.'];
    if (nm === 'Secundarios–tierra') return ['Secundarios (puente)', 'Tierra', '', 'Primario puenteado y a tierra.'];
    if ((m = nm.match(/^Núcleo (\d)–tierra$/))) return ['Secundario ' + m[1], 'Tierra', '', 'Los demás secundarios y el primario a tierra.'];
    if ((m = nm.match(/^Núcleo (\d)–núcleo (\d)$/))) return ['Secundario ' + m[1], 'Secundario ' + m[2], '', 'Primario a tierra.'];
    return [nm, 'Tierra', '', ''];
  }
  function ancla(tx) {
    if (!tx) return '';
    let m;
    if ((m = tx.match(/^Entrada polo ([ABC])/))) return 'in' + m[1];
    if ((m = tx.match(/^Salida polo ([ABC])/))) return 'out' + m[1];
    if ((m = tx.match(/^Fase ([ABC])/))) return 'in' + m[1];
    if (/^Bornes AT/.test(tx)) return 'hv';
    if (/^Bornes BT/.test(tx)) return 'lv';
    if (/^Primario/.test(tx)) return 'prim';
    if ((m = tx.match(/^Secundario (\d)/))) return 'sec' + m[1];
    if (/^Secundario/.test(tx)) return 'sec';
    if (/Tierra|tierra|Tanque/.test(tx)) return 'gnd';
    return '';
  }

  // Prueba nueva, vacía (sin lecturas de ejemplo)
  function pruebaNueva(tipo, base) {
    const b = base || {};
    return {
      id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      creado: Date.now(), actualizado: Date.now(), tipo: tipo,
      numInforme: '', ot: '', cliente: b.cliente || '', nit: b.nit || '', ubicacion: '', subest: '', bahia: '', fecha: hoy(),
      placa: {}, medio: tipo === 'trafo' ? 'aceite' : 'seco', temp: '', tempAmb: '', hum: '',
      corriente: 100, limite: '', fabrica: '', cl: ['', '', ''],
      unidad: 'GΩ', ipExtra: false, lect: {}, volt: {}, cfg: 0,
      logoEmp: b.logoEmp || '', logoCli: '', realizo: b.realizo || '', reviso: b.reviso || '',
      instMicro: b.instMicro || '', instMeg: b.instMeg || '',
      fotos: [], obsAisl: '', obsGeneral: ''
    };
  }

  // Evalúa una prueba completa: contactos, aislamiento y resultado general
  function evaluar(p) {
    const T = TIPOS[p.tipo] || TIPOS.interruptor;
    const placa = p.placa || {};
    // Contactos
    const cl = p.cl || ['', '', ''];
    const vals = cl.map(num);
    const lim = num(p.limite);
    const dmax = 50;
    const got = vals.filter((v) => v != null);
    let desv = null;
    if (got.length >= 2) { const mn = Math.min.apply(null, got), mx = Math.max.apply(null, got); desv = mn > 0 ? (mx - mn) / mn * 100 : null; }
    const desvBad = desv != null && desv > dmax;
    const maxV = got.length ? Math.max.apply(null, got) : null;
    const polos = ['A', 'B', 'C'].map((nm, i) => {
      const v = vals[i]; let k = 'na', txt = 'Sin dato';
      if (v != null) {
        if (lim != null && v > lim) { k = 'bad'; txt = 'No cumple'; }
        else if (desvBad && v === maxV) { k = 'warn'; txt = 'Revisar'; }
        else { k = 'ok'; txt = lim == null ? 'Sin límite' : 'Cumple'; }
      }
      return { letra: nm, v: v, k: k, txt: txt };
    });
    let cK = 'na', cTxt = 'Pendiente';
    if (T.contactos) {
      if (vals.some((v) => v == null)) { cK = 'na'; cTxt = got.length ? got.length + ' de 3' : 'Pendiente'; }
      else if (polos.some((x) => x.k === 'bad')) { cK = 'bad'; cTxt = 'No cumple'; }
      else if (desvBad) { cK = 'warn'; cTxt = 'Revisar'; }
      else if (lim == null) { cK = 'warn'; cTxt = 'Falta límite'; }
      else { cK = 'ok'; cTxt = 'Cumple'; }
    }
    const normaSw = p.tipo === 'seccionador' ? 'IEC 62271-102' : 'IEC 62271-100';
    const inNom = num(placa.in);
    const corrRec = inNom != null && inNom < 100 ? Math.max(50, Math.min(inNom, 100)) : 100;
    const cCriterio = 'Máximo ' + (lim != null ? fmt(lim, 1) + ' µΩ' : '(falta el límite del fabricante)') + ' por polo según fabricante (' + normaSw + ' y 62271-1) y desviación ≤ ' + dmax + ' % frente al polo de menor valor (ANSI/NETA ATS-2025).';

    // Aislamiento
    const f = p.unidad === 'GΩ' ? 1000 : 1;
    const medio = p.medio || 'aceite';
    const seco = T.pi && medio === 'seco';
    const piOn = T.pi && (!seco || !!p.ipExtra);
    const kvOf = (n) => n === 'at' ? num(placa.kvat) : n === 'bt' ? num(placa.kvbt) : n === 'sec' ? 0.6 : num(placa.kv);
    const rec = (n) => {
      const kv = kvOf(n); if (kv == null) return null;
      if (T.tabla === 1) { const r = TABLA1.find((x) => kv <= x[0]); return { v: r[1], min: r[2], ref: 'ANSI/NETA ATS-2025 Tabla 100.1', kv: kv, sec: n === 'sec' }; }
      const r = TABLA5.find((x) => kv <= x[0]); return { v: r[1], min: medio === 'seco' ? r[3] : r[2], ref: 'ANSI/NETA ATS-2025 Tabla 100.5', kv: kv, sec: n === 'sec' };
    };
    const tC = num(p.temp), tA = num(p.tempAmb), rh = num(p.hum);
    const aceite = T.tabla === 5 && medio === 'aceite';
    const kRaw = factor20(tC, aceite);
    const K = kRaw == null ? 1 : kRaw;
    const td = rocio(tA, rh);
    const margen = (td != null && tC != null) ? tC - td : null;
    const humK = margen == null ? 'na' : margen < 3 ? 'bad' : (rh != null && rh >= 80) || margen < 5 ? 'warn' : 'ok';
    const cdef = cfgDe(p);
    const lect = p.lect || {}, voltS = p.volt || {};
    const cfgs = cdef.map((c, i) => {
      const L = lect[i] || {}; const R = rec(c[2]);
      const volt = voltS[i] != null ? voltS[i] : (R ? R.v : 2500);
      const min = R ? R.min : null;
      const m = (x) => { const n2 = num(x); return n2 == null ? null : n2 * f; };
      const R15 = m(L.r15), R30 = m(L.r30), R60 = m(L.r60), R600 = m(L.r600);
      const R20 = R60 == null ? null : R60 * K;
      const dar = (!T.solo1 && R60 != null && R30) ? R60 / R30 : null;
      const pi = (piOn && R600 != null && R60) ? R600 / R60 : null;
      let k = 'na', txt = 'Pendiente';
      if (R60 != null) {
        if (min != null && R20 < min) { k = 'bad'; txt = 'No cumple'; }
        else if (pi != null && pi < 1) { k = 'bad'; txt = 'No cumple'; }
        else if (pi != null && pi < 2 && R60 <= 5000) { k = 'warn'; txt = 'Revisar'; }
        else if (piOn && pi == null) { k = 'na'; txt = 'Falta 10 min'; }
        else if (min == null) { k = 'na'; txt = 'Sin mínimo'; }
        else { k = 'ok'; txt = 'Cumple'; }
      }
      const cn = conexion(p.tipo, c[0]);
      return { i: i, nombre: c[0], det: c[1], R: R, volt: volt, min: min, L: L, R15: R15, R30: R30, R60: R60, R600: R600, R20: R20, dar: dar, pi: pi, k: k, txt: txt, cn: cn };
    });
    const done = cfgs.filter((c) => c.R60 != null).length;
    let aK = 'na', aTxt = 'Pendiente';
    if (done > 0) {
      if (cfgs.some((c) => c.k === 'bad')) { aK = 'bad'; aTxt = 'No cumple'; }
      else if (cfgs.some((c) => c.k === 'warn')) { aK = 'warn'; aTxt = 'Revisar'; }
      else if (done < cfgs.length) { aK = 'na'; aTxt = done + ' de ' + cfgs.length; }
      else if (cfgs.some((c) => c.k === 'na')) { aK = 'na'; aTxt = 'Incompleto'; }
      else { aK = 'ok'; aTxt = 'Cumple'; }
    }
    const comps = (T.contactos ? [cK] : []).concat([aK]);
    const gK = comps.indexOf('bad') >= 0 ? 'bad' : comps.indexOf('warn') >= 0 ? 'warn' : comps.indexOf('na') >= 0 ? 'na' : 'ok';
    const gTxt = { ok: 'Cumple', bad: 'No cumple', warn: 'Revisar', na: 'Incompleto' }[gK];
    return {
      T: T, placa: placa,
      c: { vals: vals, lim: lim, desv: desv, desvBad: desvBad, dmax: dmax, polos: polos, cK: cK, cTxt: cTxt, inNom: inNom, corrRec: corrRec, criterio: cCriterio, normaSw: normaSw, got: got.length },
      a: { cfgs: cfgs, done: done, aK: aK, aTxt: aTxt, piOn: piOn, seco: seco, aceite: aceite, kRaw: kRaw, K: K, td: td, margen: margen, humK: humK, tC: tC, tA: tA, rh: rh, medio: medio },
      gK: gK, gTxt: gTxt
    };
  }

  G.PR = { TIPOS, TABLA1, TABLA5, T14, TENSIONES_KV, GRUPOS, CORRIENTES, MODELOS, MANDOS, MEDIOS, MARCAS_TIPO, MARCAS,
    norm, num, fmt, fmtR, fmtV, fmtT, classDar, classPi, factor20, rocio, hoy, cfgDe, conexion, ancla, pruebaNueva, evaluar };
})(window);
