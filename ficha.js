// Ficha del cliente: lo que pide una empresa para dar de alta un negocio. Sólo la ve el superadmin.
// Usa token, api, aviso, preguntar, esc, recargar y mostrarPin de admin.html / pin.js.

function estadoPago(f){
  if(!f.pagado_hasta) return null;
  const hoy = new Date(); hoy.setHours(0,0,0,0);
  const dias = Math.round((new Date(f.pagado_hasta + 'T00:00:00') - hoy) / 86400000);
  if(dias < 0) return { c: 'mal', t: `VENCIDO hace ${-dias} día(s)` };
  if(dias <= 5) return { c: 'ojo', t: `Vence en ${dias} día(s)` };
  return { c: 'bien', t: `Pagado hasta ${f.pagado_hasta}` };
}

const SECCIONES = [
  ['El negocio', [
    ['nombre', 'Nombre comercial (como lo conoce la gente) *', 'text'],
    ['razon_social', 'Razón social / nombre legal (como en el IRS)', 'text'],
    ['tipo_entidad', 'Tipo de empresa', ['', 'LLC', 'Corporación (Inc.)', 'Dueño único (Sole proprietor)', 'Sociedad (Partnership)', 'Otro']],
    ['tax_id', 'Tax ID / EIN (ej. 12-3456789)', 'text'],
    ['tipo_negocio', 'Tipo de negocio', ['', 'Restaurante', 'Taquería', 'Nevería / paletería', 'Food truck', 'Cafetería', 'Panadería', 'Tienda', 'Otro']],
    ['tel_negocio', 'Teléfono del negocio', 'tel'],
    ['email_negocio', 'Correo del negocio', 'email'],
    ['calle', 'Dirección (calle y número)', 'text'],
    ['ciudad', 'Ciudad', 'text'], ['estado', 'Estado', 'text'], ['zip', 'ZIP', 'text'],
  ]],
  ['Dueño o encargado', [
    ['contacto', 'Nombre de la persona', 'text'], ['puesto', 'Puesto (dueño, gerente…)', 'text'],
    ['celular', 'Celular / WhatsApp', 'tel'], ['email_contacto', 'Correo', 'email'],
    ['cobro_contacto', 'Quién paga (si es otra persona)', 'text'], ['cobro_tel', 'Teléfono de quien paga', 'tel'],
  ]],
  ['Servicio y cobro', [
    ['plan', 'Plan', ['', 'Básico (menú QR)', 'Menú QR + teles', 'Completo']],
    ['teles', 'Número de teles', 'number'],
    ['instalacion', 'Costo de instalación ($)', 'number'], ['mensualidad', 'Mensualidad ($)', 'number'],
    ['inicio', 'Fecha de inicio', 'date'], ['dia_cobro', 'Día de cobro de cada mes (1–28)', 'number'],
    ['forma_pago', 'Forma de pago', ['', 'Efectivo', 'Cheque', 'Zelle', 'Transferencia', 'Tarjeta (cobro automático)', 'ACH (cargo automático al banco)']],
    ['tarjeta_ultimos4', 'Tarjeta: sólo los últimos 4 números', 'text'],
    ['pagado_hasta', 'Pagado hasta (fecha)', 'date'],
    ['w9', 'W-9 recibido', ['', 'Sí', 'No']], ['contrato', 'Contrato firmado', ['', 'Sí', 'No']],
  ]],
];

// los espacios de la ficha (vacíos si f no trae nada)
function camposFicha(f = {}){
  const ancho = ['calle', 'razon_social', 'nombre'];
  const campo = ([k, t, tipo]) => `<div class="${ancho.includes(k) ? 'ancho' : ''}"><label>${t}</label>${
    Array.isArray(tipo) ? `<select data-k="${k}">${tipo.map(o => `<option ${o === (f[k] || '') ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`
    : `<input data-k="${k}" type="${tipo}" value="${esc(f[k] || '')}" ${k === 'tarjeta_ultimos4' ? 'maxlength="4" inputmode="numeric" placeholder="1234"' : ''}>`}</div>`;
  return `${SECCIONES.map(([t, cs]) => `<h3>${t}</h3><div class="campos">${cs.map(campo).join('')}</div>`).join('')}
    <div style="color:#ffb3a8;font-size:12px;margin-top:8px">⚠ Nunca anotes el número completo de la tarjeta ni de la cuenta del banco. Los cobros automáticos se hacen con un procesador (Stripe, Square, Clover…).</div>
    <h3>Notas</h3><textarea data-k="notas" rows="3">${esc(f.notas || '')}</textarea>`;
}
function leerCampos(caja){ const d = {}; caja.querySelectorAll('[data-k]').forEach(x => d[x.dataset.k] = x.value.trim()); return d; }
async function fichaValida(datos){
  // campo por campo (no juntos, porque fechas + teléfono parecerían una tarjeta)
  if(Object.values(datos).some(v => /\d{12,}/.test(v.replace(/[\s-]/g, '')))){ aviso('Parece que hay un número de tarjeta o de cuenta. Bórralo y deja sólo los últimos 4.'); return false; }
  if(datos.tax_id && !/^\d{2}-?\d{7}$/.test(datos.tax_id) && !await preguntar('El Tax ID / EIN normalmente es así: 12-3456789. ¿Guardarlo como está?', 'Sí, guardar')) return false;
  return true;
}

// ver / cambiar la información de un cliente que ya existe
function abrirFicha(n){
  const d = document.createElement('dialog'); d.className = 'ficha';
  d.innerHTML = `<h2 class="titulo" style="margin:0 0 4px">${esc(n.nombre)}</h2>
    <div style="color:var(--tenue);font-size:12px">/${esc(n.slug)} · Sólo tú ves esta información.</div>
    ${camposFicha({ ...(n.ficha || {}), nombre: n.nombre })}
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn sec" data-x="no">Cerrar</button><button class="btn" data-x="si">Guardar cambios</button></div>`;
  document.body.appendChild(d); d.showModal();
  d.querySelector('[data-x="no"]').onclick = () => { d.close(); d.remove(); };
  d.querySelector('[data-x="si"]').onclick = async () => {
    const datos = leerCampos(d); if(!await fichaValida(datos)) return;
    const { nombre, ...ficha } = datos;
    const r = await api('/api/admin/ficha', { slug: n.slug, nombre, ficha }, token);
    if(!r.ok) return aviso(r.d.error || 'No se pudo guardar');
    d.close(); d.remove(); aviso('Información guardada'); recargar();
  };
}

// formulario de "Agregar cliente" con todos los espacios en blanco
// (lo escrito se guarda en `borrador` para que no se pierda si la lista se vuelve a pintar)
let borrador = {};
function formularioNuevo(caja){
  caja.innerHTML = `<div class="ficha-form">${camposFicha(borrador)}
    <h3>Acceso del dueño</h3><div class="campos">
      <div><label>Dirección web corta (gdmenus.com/...)</label><input id="cSlug" placeholder="corta, ej. tg o rosy" value="${esc(borrador._slug || '')}"></div>
      <div><label>PIN del dueño (6 números)</label><input id="cPin" inputmode="numeric" maxlength="6" placeholder="vacío = el sistema pone uno" value="${esc(borrador._pin || '')}"></div></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn sec" id="cLimpiar">Borrar todo</button><button class="btn" id="cOk">Crear cliente</button></div></div>`;
  const nom = caja.querySelector('[data-k="nombre"]'), slug = caja.querySelector('#cSlug');
  let slugTocado = !!borrador._slugTocado;
  caja.addEventListener('input', () => { borrador = { ...leerCampos(caja), _slug: slug.value, _pin: caja.querySelector('#cPin').value, _slugTocado: slugTocado }; });
  slug.oninput = () => { slugTocado = true; borrador._slugTocado = true; };
  nom.oninput = () => { if(!slugTocado) slug.value = nom.value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };
  caja.querySelector('#cLimpiar').onclick = async () => { if(await preguntar('¿Borrar lo que llevas escrito?', 'Sí, borrar')){ borrador = {}; formularioNuevo(caja); } };
  caja.querySelector('#cOk').onclick = async () => {
    const datos = leerCampos(caja);
    if(!datos.nombre){ nom.focus(); return aviso('Falta el nombre comercial'); }
    if(!await fichaValida(datos)) return;
    const { nombre, ...ficha } = datos;
    const r = await api('/api/admin/nuevo', { nombre, slug: slug.value, pin: caja.querySelector('#cPin').value }, token);
    if(!r.ok) return aviso(r.d.error || 'Error');
    const r2 = await api('/api/admin/ficha', { slug: slug.value, ficha }, token);
    borrador = {};
    await recargar();
    mostrarPin(`Cliente <b>${esc(nombre)}</b> creado${r2.ok ? '' : ' (pero su información no se guardó, ábrela y guárdala otra vez)'}.<br>
      PIN del dueño: <b style="font-size:22px;letter-spacing:3px">${r.d.pin}</b><br><small>Su app: dueno.html?n=${esc(slug.value)}</small>`);
    document.getElementById('pinbox').scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
}

// Prospectos: gente que llenó "Quiero mi menú" en gdmenus.com (sólo existe en la versión de internet)
async function cargarProspectos(){
  const caja = document.getElementById('prospectos'); if(!caja) return;
  const r = await api('/api/admin/prospectos', null, token);
  if(r.status === 404){ caja.innerHTML = ''; return; }      // en la compu no hay formulario
  if(!r.ok){ caja.innerHTML = `<div style="color:#ff8a7a">${esc(r.d.error || 'No se pudieron cargar')}</div>`; return; }
  const nuevos = r.d.filter(p => !p.visto).length;
  caja.innerHTML = `<h2 style="font-family:Oswald;color:var(--crema);margin-top:28px">Gente interesada ${nuevos ? `<span class="pago ojo" style="vertical-align:middle">${nuevos} nuevo(s)</span>` : ''}</h2>
    <div style="color:var(--tenue);font-size:13px;margin-bottom:8px">Los que llenaron "Quiero mi menú" en gdmenus.com. Llámales y márcalos como atendidos.</div>
    ${r.d.length ? r.d.map(p => `<div class="fila" style="${p.visto ? 'opacity:.55' : ''}"><div class="n"><b>${esc(p.nombre)}${p.negocio ? ' · ' + esc(p.negocio) : ''}</b>
      <small>${esc(p.creado)}${p.ciudad ? ' · ' + esc(p.ciudad) : ''}${p.tipo ? ' · ' + esc(p.tipo) : ''}${p.teles ? ' · teles: ' + esc(p.teles) : ''}</small>
      <small>${p.telefono ? `📞 <a href="tel:${esc(p.telefono)}" style="color:var(--crema)">${esc(p.telefono)}</a> ` : ''}${p.correo ? `✉️ <a href="mailto:${esc(p.correo)}" style="color:var(--crema)">${esc(p.correo)}</a>` : ''}</small>
      ${p.mensaje ? `<small style="color:var(--texto)">“${esc(p.mensaje)}”</small>` : ''}</div>
      <button class="btn ${p.visto ? 'sec' : ''}" style="font-size:13px" data-visto="${p.id}" data-v="${p.visto ? 0 : 1}">${p.visto ? 'Marcar como nuevo' : '✓ Ya lo atendí'}</button></div>`).join('')
      : '<div style="color:var(--tenue)">Todavía nadie se ha registrado.</div>'}`;
  caja.querySelectorAll('[data-visto]').forEach(b => b.onclick = async () => {
    await api('/api/admin/prospecto-visto', { id: +b.dataset.visto, visto: b.dataset.v === '1' }, token); cargarProspectos();
  });
}
