/* Informe PDF armado en el celular: datos, lecturas, veredictos con norma,
   firmas, anexo fotográfico y certificados de calibración. */
(function (G) {
  'use strict';
  const C = { tinta: [20, 26, 33], mut: [90, 100, 112], linea: [214, 220, 226], acento: [14, 116, 144], fondo: [244, 247, 249], ok: [21, 122, 62], bad: [179, 38, 30], warn: [138, 90, 0], na: [74, 82, 92] };
  const ESTADO = { ok: 'ok', bad: 'bad', warn: 'warn', na: 'na' };
  let libs = null, fuentes = null;

  function script(src) { return new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => mal(new Error('No se pudo cargar ' + src)); document.head.appendChild(s); }); }
  function cargarLibs() {
    if (libs) return libs;
    if (window.jspdf && window.jspdf.jsPDF && window.jspdf.jsPDF.API.autoTable) { libs = Promise.resolve(); return libs; }
    libs = script('vendor/jspdf.umd.min.js').then(() => script('vendor/jspdf.plugin.autotable.min.js')).catch((e) => { libs = null; throw e; });
    return libs;
  }
  const b64 = (buf) => { let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  function cargarFuentes() {
    if (fuentes) return fuentes;
    fuentes = Promise.all(['fonts/DejaVuSans.ttf', 'fonts/DejaVuSans-Bold.ttf'].map((u) => fetch(u).then((r) => { if (!r.ok) throw new Error('fuente'); return r.arrayBuffer(); }).then(b64))).catch((e) => { fuentes = null; throw e; });
    return fuentes;
  }
  const aDataUrl = (blob) => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(blob); });
  function imagen(id) {
    if (!id) return Promise.resolve(null);
    return DB.archivo(id).then((a) => {
      if (!a || !a.blob || a.pdf) return null;
      return aDataUrl(a.blob).then((d) => new Promise((ok) => { const im = new Image(); im.onload = () => ok({ d: d, w: im.naturalWidth, h: im.naturalHeight, fmt: /png/i.test(a.blob.type) ? 'PNG' : 'JPEG' }); im.onerror = () => ok(null); im.src = d; }));
    }).catch(() => null);
  }
  const fechaTxt = (iso) => { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? m[3] + '/' + m[2] + '/' + m[1] : (iso || '—'); };

  function generar(p, aj, prog) {
    const { TIPOS, fmt, fmtR, fmtV, evaluar } = PR;
    const e = evaluar(p), T = e.T, a = e.a;
    const avisos = [];
    prog && prog('Cargando herramientas del PDF…');
    return Promise.all([cargarLibs(), cargarFuentes()]).then(([, f]) => {
      prog && prog('Preparando imágenes…');
      const logoE = aj.logos.find((l) => l.id === p.logoEmp), logoC = aj.logos.find((l) => l.id === p.logoCli);
      const fR = aj.firmantes.find((x) => x.id === p.realizo), fV = aj.firmantes.find((x) => x.id === p.reviso);
      const insts = (T.contactos ? [['Micro-ohmímetro', aj.instrumentos.find((i) => i.id === p.instMicro)]] : []).concat([['Megóhmetro', aj.instrumentos.find((i) => i.id === p.instMeg)]]);
      const fotos = (p.fotos || []).filter((x) => /^(\w+:placa|\w+:contactos|\d+:aisl)$/.test(x.k) && (x.k.indexOf(':aisl') < 0 || +x.k.split(':')[0] < a.cfgs.length)).map((x, i) => ({ x: x, i: i, o: /:placa$/.test(x.k) ? 0 : /:contactos$/.test(x.k) ? 1 : 2 + (+x.k.split(':')[0]) })).sort((m, n) => m.o - n.o || m.i - n.i).map((m) => m.x);
      return Promise.all([imagen(logoE && logoE.arch), imagen(logoC && logoC.arch), imagen(fR && fR.firma), imagen(fV && fV.firma), Promise.all(fotos.map((x) => imagen(x.arch))), Promise.all(insts.map((q) => q[1] && q[1].cert ? DB.archivo(q[1].cert) : null))])
        .then(([iE, iC, sR, sV, iF, certs]) => armar({ f, iE, iC, sR, sV, iF, certs, fotos, insts, fR, fV, logoE, logoC }));
    });

    function armar(o) {
      prog && prog('Armando el informe…');
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
      doc.addFileToVFS('DejaVuSans.ttf', o.f[0]); doc.addFont('DejaVuSans.ttf', 'DejaVu', 'normal');
      doc.addFileToVFS('DejaVuSans-Bold.ttf', o.f[1]); doc.addFont('DejaVuSans-Bold.ttf', 'DejaVu', 'bold');
      doc.setFont('DejaVu', 'normal');
      const W = 210, H = 297, M = 14, ancho = W - 2 * M, TOP = 36, BOT = H - 16;
      let y = TOP;
      const col = (k) => C[ESTADO[k] || 'na'];
      const nueva = () => { doc.addPage(); y = TOP; };
      const cabe = (h) => { if (y + h > BOT) nueva(); };
      const titulo = (t) => { cabe(14); doc.setFont('DejaVu', 'bold'); doc.setFontSize(12); doc.setTextColor(...C.acento); const L = doc.splitTextToSize(t, ancho); doc.text(L, M, y + 5); const ex = (L.length - 1) * 5.2; doc.setDrawColor(...C.acento); doc.setLineWidth(0.4); doc.line(M, y + 7 + ex, M + ancho, y + 7 + ex); y += 11 + ex; doc.setTextColor(...C.tinta); };
      const parrafo = (t, tam, color) => { doc.setFont('DejaVu', 'normal'); doc.setFontSize(tam || 8.5); doc.setTextColor(...(color || C.mut)); const L = doc.splitTextToSize(t, ancho); L.forEach((ln) => { cabe(4.2); doc.text(ln, M, y + 3); y += (tam || 8.5) * 0.45; }); y += 1.5; doc.setTextColor(...C.tinta); };
      const baseTabla = { margin: { left: M, right: M, top: TOP, bottom: 18 }, styles: { font: 'DejaVu', fontSize: 8.5, cellPadding: 1.8, textColor: C.tinta, lineColor: C.linea, lineWidth: 0.2 }, headStyles: { font: 'DejaVu', fontStyle: 'bold', fillColor: C.acento, textColor: [255, 255, 255] }, alternateRowStyles: { fillColor: C.fondo }, theme: 'grid' };
      const tabla = (opts) => { doc.autoTable(Object.assign({}, baseTabla, { startY: y }, opts, { styles: Object.assign({}, baseTabla.styles, opts.styles || {}), headStyles: Object.assign({}, baseTabla.headStyles, opts.headStyles || {}) })); y = doc.lastAutoTable.finalY + 5; };
      const pares = (filas) => { const out = []; for (let i = 0; i < filas.length; i += 2) out.push([filas[i][0], filas[i][1] || '—', filas[i + 1] ? filas[i + 1][0] : '', filas[i + 1] ? (filas[i + 1][1] || '—') : '']); return out; };
      const datoStyle = { 0: { fontStyle: 'bold', textColor: C.mut, cellWidth: 34 }, 2: { fontStyle: 'bold', textColor: C.mut, cellWidth: 34 } };

      // Encabezado del documento
      const nombreEq = T.nombre + (p.bahia ? ' · ' + p.bahia : '');
      doc.setFont('DejaVu', 'bold'); doc.setFontSize(16); doc.setTextColor(...C.tinta);
      doc.text(doc.splitTextToSize(nombreEq, ancho - 46), M, y + 6);
      doc.setFont('DejaVu', 'normal'); doc.setFontSize(9); doc.setTextColor(...C.mut);
      doc.text([p.subest, p.ubicacion, fechaTxt(p.fecha)].filter(Boolean).join(' · ') || ' ', M, y + 12);
      // Sello de resultado
      const gc = col(e.gK); doc.setDrawColor(...gc); doc.setLineWidth(0.8); doc.roundedRect(W - M - 42, y, 42, 15, 2, 2, 'S');
      doc.setFontSize(7); doc.setTextColor(...C.mut); doc.text('RESULTADO GENERAL', W - M - 21, y + 5, { align: 'center' });
      doc.setFont('DejaVu', 'bold'); doc.setFontSize(12); doc.setTextColor(...gc); doc.text(e.gTxt, W - M - 21, y + 11.5, { align: 'center' });
      y += 20;

      titulo('Datos generales');
      tabla({ body: pares([['Informe N.º', p.numInforme], ['Orden de trabajo', p.ot], ['Cliente', p.cliente], ['NIT', p.nit], ['Ubicación', p.ubicacion], ['Subestación', p.subest], ['Bahía', p.bahia], ['Fecha', fechaTxt(p.fecha)], ['Ejecutó', (aj.empresa && aj.empresa.nombre) || (o.logoE && o.logoE.nombre) || ''], ['NIT ejecutor', aj.empresa && aj.empresa.nit]]), columnStyles: datoStyle, alternateRowStyles: {} });

      titulo('Datos de placa');
      const placa = T.placa.map((x) => [x[1], (p.placa || {})[x[0]]]).concat(T.tabla === 5 ? [['Medio aislante', p.medio === 'aceite' ? 'En aceite' : 'Seco']] : []);
      tabla({ body: pares(placa), columnStyles: datoStyle, alternateRowStyles: {} });

      titulo('Condiciones de la prueba');
      tabla({ head: [['Temp. ambiente', a.aceite ? 'Temp. del aceite' : 'Temp. del equipo', 'Humedad relativa', 'Punto de rocío', 'Margen sobre rocío', 'Factor a 20 °C']], body: [[p.tempAmb ? p.tempAmb + ' °C' : '—', p.temp ? p.temp + ' °C' : '—', p.hum ? p.hum + ' %' : '—', a.td == null ? '—' : fmt(a.td, 1) + ' °C', a.margen == null ? '—' : fmt(a.margen, 1) + ' °C', a.kRaw == null ? '—' : fmt(a.K, 2)]], styles: { halign: 'center' } });

      titulo('Instrumentos utilizados');
      tabla({ head: [['Instrumento', 'Marca y modelo', 'Serie', 'Calibración', 'Certificado']], body: o.insts.map((q) => q[1] ? [q[0], q[1].nombre, q[1].serie || '—', fechaTxt(q[1].fechaCal), q[1].cert ? 'Anexo' : 'Sin certificado'] : [q[0], 'Sin registrar', '—', '—', '—']) });
      o.insts.forEach((q) => { if (!q[1]) avisos.push('Falta elegir el ' + q[0].toLowerCase() + '.'); else if (!q[1].cert) avisos.push('El ' + q[0].toLowerCase() + ' no tiene certificado.'); });

      // Contactos
      if (T.contactos) {
        titulo('Resistencia de contactos');
        tabla({ head: [['Polo', 'Lectura (µΩ)', 'Límite (µΩ)', 'Resultado']], body: e.c.polos.map((po) => ['Polo ' + po.letra, fmt(po.v, 1), e.c.lim != null ? fmt(e.c.lim, 1) : 'Sin dato', po.v == null ? 'Sin dato' : po.txt]), columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' } },
          didParseCell: (d) => { if (d.section === 'body' && d.column.index === 3) { const k = e.c.polos[d.row.index].k; d.cell.styles.textColor = col(k); d.cell.styles.fontStyle = 'bold'; } } });
        tabla({ body: [['Corriente de prueba', p.corriente + ' A DC', 'Desviación entre polos', e.c.desv == null ? '—' : fmt(e.c.desv, 1) + ' % (máx. 50 %)'], ['Valor de fábrica', p.fabrica ? p.fabrica + ' µΩ' : '—', 'Veredicto', e.c.cTxt]], columnStyles: datoStyle, alternateRowStyles: {},
          didParseCell: (d) => { if (d.section === 'body' && d.row.index === 1 && d.column.index === 3) { d.cell.styles.textColor = col(e.c.cK); d.cell.styles.fontStyle = 'bold'; } } });
        parrafo('Criterio: ' + e.c.criterio);
      }

      // Aislamiento
      titulo('Resistencia de aislamiento');
      const u = p.unidad || 'GΩ';
      const lecL = (c, k) => c.L[k] ? c.L[k] : '—';
      let head, body, colRes;
      if (T.solo1) {
        head = [['Configuración', 'Conexión L / E', 'Tensión', '1 min (' + u + ')', 'R 1 min a 20 °C', 'Mínimo a 20 °C', 'Resultado']];
        body = a.cfgs.map((c) => [c.nombre, c.cn[0] + ' / ' + c.cn[1], fmtV(c.volt), lecL(c, 'r60'), fmtR(c.R20), c.min != null ? fmtR(c.min) : '—', c.txt]); colRes = 6;
      } else {
        head = [['Configuración', 'Tensión', '15 s', '30 s', '1 min'].concat(a.piOn ? ['10 min'] : []).concat(['R 1 min 20 °C', 'Mínimo 20 °C', 'DAR'].concat(a.piOn ? ['IP'] : []).concat(['Resultado']))];
        body = a.cfgs.map((c) => [c.nombre, fmtV(c.volt), lecL(c, 'r15'), lecL(c, 'r30'), lecL(c, 'r60')].concat(a.piOn ? [lecL(c, 'r600')] : []).concat([fmtR(c.R20), c.min != null ? fmtR(c.min) : '—', fmt(c.dar, 2)]).concat(a.piOn ? [fmt(c.pi, 2)] : []).concat([c.txt]));
        colRes = head[0].length - 1;
      }
      tabla({ head: head, body: body, styles: { fontSize: 7.6, cellPadding: 1.4 }, headStyles: { fontSize: 7.2 },
        didParseCell: (d) => { if (d.section === 'body' && d.column.index === colRes) { d.cell.styles.textColor = col(a.cfgs[d.row.index].k); d.cell.styles.fontStyle = 'bold'; } if (d.column.index > 0 && !(T.solo1 && d.column.index === 1)) d.cell.styles.halign = 'center'; } });
      if (!T.solo1) parrafo('Lecturas en ' + u + ' tal como se tomaron. La guarda (G) se conectó según cada configuración: ' + a.cfgs.map((c) => c.nombre + ': L ' + c.cn[0] + ', E ' + c.cn[1] + (c.cn[2] ? ', G ' + c.cn[2] : '')).join('; ') + '.');
      const crit = [];
      crit.push('Mínimos a 20 °C y tensión de prueba según ' + (T.tabla === 1 ? 'ANSI/NETA ATS-2025 Tabla 100.1' : 'ANSI/NETA ATS-2025 Tabla 100.5 (' + (a.medio === 'aceite' ? 'aislamiento en aceite' : 'aislamiento seco') + ')') + '.');
      crit.push(a.kRaw == null ? 'Sin temperatura del equipo: las lecturas no se corrigieron a 20 °C.' : 'Lecturas corregidas a 20 °C con factor ' + fmt(a.K, 2) + ' para ' + fmt(a.tC, 1) + ' °C (ANSI/NETA ATS-2025 Tabla 100.14, aislamiento ' + (a.aceite ? 'en aceite' : 'sólido') + ').');
      if (a.piOn) crit.push('Índice de polarización: ≥ 2,0 bueno, entre 1,0 y 2,0 revisar, < 1,0 no cumple (IEEE 43-2013, IEEE C57.152-2013). Con R 1 min mayor a 5 GΩ el IP puede no ser concluyente.');
      else if (T.solo1) crit.push('Equipo de maniobra: una lectura a 1 minuto por configuración.');
      else if (a.seco) crit.push('Aislamiento seco: prueba de 1 minuto. DAR informativo e IP opcional.');
      if (a.humK === 'bad' || a.humK === 'warn') crit.push('Humedad: el equipo estaba ' + fmt(a.margen, 1) + ' °C por encima del punto de rocío. Cerca de la condensación las lecturas pueden salir bajas.');
      parrafo('Criterios: ' + crit.join(' '));
      if ((p.obsAisl || '').trim()) parrafo('Observaciones de la medición: ' + p.obsAisl.trim(), 8.5, C.tinta);

      // Resultado general
      titulo('Resultado');
      tabla({ body: (T.contactos ? [['Resistencia de contactos', e.c.cTxt]] : []).concat([['Resistencia de aislamiento', a.aTxt], ['Resultado general', e.gTxt]]), columnStyles: { 0: { fontStyle: 'bold', cellWidth: 70 } }, alternateRowStyles: {},
        didParseCell: (d) => { if (d.section === 'body' && d.column.index === 1) { const ks = (T.contactos ? [e.c.cK] : []).concat([a.aK, e.gK]); d.cell.styles.textColor = col(ks[d.row.index]); d.cell.styles.fontStyle = 'bold'; } } });

      titulo('Normas aplicadas');
      tabla({ body: T.normas.map((n) => [n[0], n[1]]), columnStyles: { 0: { fontStyle: 'bold', cellWidth: 52 } }, alternateRowStyles: {} });

      if ((p.obsGeneral || '').trim()) { titulo('Observaciones'); parrafo(p.obsGeneral.trim(), 9, C.tinta); }

      // Firmas
      cabe(52); titulo('Firmas');
      const bw = (ancho - 10) / 2;
      [[o.fR, o.sR, 'Realizó'], [o.fV, o.sV, 'Revisó']].forEach((q, i) => {
        const x = M + i * (bw + 10);
        if (q[1]) { const r = Math.min((bw - 10) / q[1].w, 22 / q[1].h); const w = q[1].w * r, h = q[1].h * r; try { doc.addImage(q[1].d, q[1].fmt, x + (bw - w) / 2, y + 24 - h, w, h); } catch (err) {} }
        doc.setDrawColor(...C.tinta); doc.setLineWidth(0.3); doc.line(x, y + 26, x + bw, y + 26);
        doc.setFont('DejaVu', 'bold'); doc.setFontSize(9); doc.setTextColor(...C.tinta); doc.text(q[0] ? q[0].nombre : '—', x, y + 31);
        doc.setFont('DejaVu', 'normal'); doc.setFontSize(8); doc.setTextColor(...C.mut);
        doc.text([q[2], q[0] && q[0].cargo, q[0] && q[0].mat].filter(Boolean).join(' · '), x, y + 35.5);
        if (!q[0]) avisos.push('Falta elegir quién ' + q[2].toLowerCase() + '.');
      });
      y += 42;

      // Anexo fotográfico
      const fotos = o.fotos.map((x, i) => ({ f: x, im: o.iF[i] })).filter((x) => x.im);
      if (fotos.length) {
        nueva(); titulo('Anexo fotográfico');
        const cw = (ancho - 8) / 2, ch = 62; let n = 0;
        fotos.forEach((x) => {
          const colI = n % 2; if (colI === 0 && y + ch + 12 > BOT) { nueva(); }
          const xx = M + colI * (cw + 8);
          const r = Math.min(cw / x.im.w, ch / x.im.h); const w = x.im.w * r, h = x.im.h * r;
          doc.setFillColor(...C.fondo); doc.rect(xx, y, cw, ch, 'F');
          try { doc.addImage(x.im.d, x.im.fmt, xx + (cw - w) / 2, y + (ch - h) / 2, w, h, undefined, 'FAST'); } catch (err) {}
          doc.setFont('DejaVu', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...C.tinta);
          const cap = doc.splitTextToSize('Foto ' + (n + 1) + '. ' + (x.f.nombre || x.f.etq), cw); doc.text(cap.slice(0, 2), xx, y + ch + 4);
          n++; if (colI === 1) y += ch + 13;
        });
      }

      // Certificados en imagen
      const pdfsCert = [];
      o.insts.forEach((q, i) => {
        const c = o.certs[i]; if (!c || !c.blob) return;
        if (c.pdf || /pdf/i.test(c.tipo || c.blob.type)) pdfsCert.push({ nombre: q[0] + ' · ' + q[1].nombre, blob: c.blob });
        else pdfsCert.push({ nombre: q[0] + ' · ' + q[1].nombre, blob: c.blob, img: true });
      });
      const imgsCert = pdfsCert.filter((x) => x.img);
      const certPdf = pdfsCert.filter((x) => !x.img);
      const ponerImgs = () => Promise.all(imgsCert.map((x) => aDataUrl(x.blob).then((d) => new Promise((ok) => { const im = new Image(); im.onload = () => ok({ x: x, d: d, w: im.naturalWidth, h: im.naturalHeight }); im.onerror = () => ok(null); im.src = d; })))).then((L) => {
        L.filter(Boolean).forEach((c) => { nueva(); titulo('Certificado de calibración · ' + c.x.nombre); const r = Math.min(ancho / c.w, (BOT - y) / c.h); try { doc.addImage(c.d, /png/i.test(c.x.blob.type) ? 'PNG' : 'JPEG', M + (ancho - c.w * r) / 2, y, c.w * r, c.h * r); } catch (err) {} });
      });

      return ponerImgs().then(() => {
        if (certPdf.length) { nueva(); titulo('Anexo: certificados de calibración'); certPdf.forEach((c) => parrafo('• ' + c.nombre + ' (páginas siguientes)', 9, C.tinta)); }
        // Encabezado y pie en todas las páginas
        const total = doc.getNumberOfPages();
        for (let i = 1; i <= total; i++) {
          doc.setPage(i);
          if (o.iE) { const r = Math.min(40 / o.iE.w, 14 / o.iE.h); try { doc.addImage(o.iE.d, o.iE.fmt, M, 10 + (14 - o.iE.h * r) / 2, o.iE.w * r, o.iE.h * r); } catch (err) {} }
          if (o.iC) { const r = Math.min(40 / o.iC.w, 14 / o.iC.h); try { doc.addImage(o.iC.d, o.iC.fmt, W - M - o.iC.w * r, 10 + (14 - o.iC.h * r) / 2, o.iC.w * r, o.iC.h * r); } catch (err) {} }
          doc.setFont('DejaVu', 'bold'); doc.setFontSize(10.5); doc.setTextColor(...C.tinta); doc.text('Informe de pruebas eléctricas', W / 2, 15, { align: 'center' });
          doc.setFont('DejaVu', 'normal'); doc.setFontSize(8); doc.setTextColor(...C.mut); doc.text((T.contactos ? 'Resistencia de contactos y de aislamiento' : 'Resistencia de aislamiento') + (p.numInforme ? ' · ' + p.numInforme : ''), W / 2, 20, { align: 'center' });
          doc.setDrawColor(...C.linea); doc.setLineWidth(0.3); doc.line(M, 28, W - M, 28);
          doc.line(M, H - 12, W - M, H - 12);
          doc.setFontSize(7.5); doc.text([(aj.empresa && aj.empresa.nombre) || '', nombreEq].filter(Boolean).join(' · '), M, H - 7.5);
          doc.text('Página ' + i + ' de ' + total + (certPdf.length && i === total ? ' + certificados' : ''), W - M, H - 7.5, { align: 'right' });
        }
        if (!o.iE) avisos.push('Falta el logo de la empresa.');
        const ab = doc.output('arraybuffer');
        if (!certPdf.length) return { blob: new Blob([ab], { type: 'application/pdf' }), paginas: total, avisos: avisos };
        prog && prog('Anexando certificados…');
        return (window.PDFLib ? Promise.resolve() : script('vendor/pdf-lib.min.js')).then(() => unir(ab, certPdf, total));
      });
    }

    function unir(ab, certs, total) {
      const { PDFDocument } = window.PDFLib;
      return PDFDocument.load(ab).then((base) => certs.reduce((pr, c) => pr.then(() => c.blob.arrayBuffer().then((buf) => PDFDocument.load(buf, { ignoreEncryption: true })).then((src) => base.copyPages(src, src.getPageIndices())).then((pags) => pags.forEach((pg) => base.addPage(pg))).catch(() => { avisos.push('No se pudo anexar el certificado ' + c.nombre + '.'); })), Promise.resolve()).then(() => base.save()).then((bytes) => ({ blob: new Blob([bytes], { type: 'application/pdf' }), paginas: base.getPageCount(), avisos: avisos })));
    }
  }

  G.PDF = { generar: generar };
})(window);
