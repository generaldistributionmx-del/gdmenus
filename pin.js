// Teclado de PIN compartido. entrarConPin(contenedor, largo, titulo, alEnviar(pin) -> Promise<string|null error>)
function entrarConPin(caja, largo, titulo, alEnviar){
  let pin = '';
  caja.innerHTML = `<div class="pin-caja"><h1 class="titulo" style="font-size:28px;margin:0">${titulo}</h1>
    <div style="color:var(--tenue);margin-top:6px">Escribe tu PIN de ${largo} números</div>
    <div class="puntos">${'<span></span>'.repeat(largo)}</div>
    <div class="teclado">${[1,2,3,4,5,6,7,8,9,'⌫',0,'✓'].map(k=>`<button data-k="${k}">${k}</button>`).join('')}</div>
    <div class="error"></div></div>`;
  const puntos = caja.querySelectorAll('.puntos span'), err = caja.querySelector('.error');
  const pintar = () => puntos.forEach((p,i) => p.classList.toggle('lleno', i < pin.length));
  let ocupado = false;
  async function enviar(){
    if(pin.length !== largo || ocupado) return;
    ocupado = true; err.textContent = 'Revisando…';
    const e = await alEnviar(pin);
    ocupado = false; pin = ''; pintar(); err.textContent = e || '';
  }
  function tecla(k){
    if(k === '⌫') pin = pin.slice(0,-1);
    else if(k === '✓') return enviar();
    else if(/\d/.test(k) && pin.length < largo) pin += k;
    pintar(); if(pin.length === largo) enviar();
  }
  caja.querySelector('.teclado').onclick = e => { const b = e.target.closest('button'); if(b) tecla(b.dataset.k); };
  const alTeclear = e => { if(!document.body.contains(caja.querySelector('.teclado'))) return removeEventListener('keydown', alTeclear);
    if(/^\d$/.test(e.key)) tecla(e.key); else if(e.key==='Backspace') tecla('⌫'); else if(e.key==='Enter') tecla('✓'); };
  addEventListener('keydown', alTeclear);
  // también se puede pegar el PIN (Ctrl+V)
  const alPegar = e => { if(!document.body.contains(caja.querySelector('.teclado'))) return removeEventListener('paste', alPegar);
    const t = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, largo);
    if(t){ e.preventDefault(); pin = t; pintar(); if(pin.length === largo) enviar(); } };
  addEventListener('paste', alPegar);
}
// Ventanas propias (confirm/prompt del navegador no funcionan en todos lados: en algunos regresan "No" solos)
function ventana(html, botones){
  return new Promise(ok => {
    const d = document.createElement('dialog');
    d.style.cssText = 'background:var(--tarjeta);color:var(--texto);border:1px solid var(--borde);border-radius:14px;width:min(420px,92vw);padding:18px';
    d.innerHTML = `<div style="margin-bottom:14px;line-height:1.4">${html}</div><div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">${
      botones.map((b,i) => `<button class="btn ${b.sec?'sec':''}" data-b="${i}">${b.t}</button>`).join('')}</div>`;
    document.body.appendChild(d);
    const cerrar = v => { d.close(); d.remove(); ok(v); };
    d.querySelectorAll('[data-b]').forEach(b => b.onclick = () => cerrar(botones[+b.dataset.b].v(d)));
    d.addEventListener('cancel', e => { e.preventDefault(); cerrar(botones.find(b => b.sec)?.v(d) ?? null); });
    d.showModal();
    const inp = d.querySelector('input'); if(inp){ inp.focus(); inp.select(); inp.onkeydown = e => { if(e.key==='Enter') cerrar(botones[botones.length-1].v(d)); }; }
  });
}
const _esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function preguntar(texto, si = 'Sí', no = 'Cancelar'){
  return ventana(_esc(texto).replace(/\n/g,'<br>'), [{ t: no, sec: true, v: () => false }, { t: si, v: () => true }]);
}
function pedir(texto, valor = '', ph = ''){
  return ventana(`${_esc(texto).replace(/\n/g,'<br>')}<input style="margin-top:10px" value="${_esc(valor)}" placeholder="${_esc(ph)}" inputmode="numeric">`,
    [{ t: 'Cancelar', sec: true, v: () => null }, { t: 'Aceptar', v: d => d.querySelector('input').value }]);
}
function mostrarLink(texto, url){ return ventana(`${_esc(texto)}<input style="margin-top:10px" value="${_esc(url)}" readonly>`, [{ t: 'Cerrar', v: () => null }]); }

function aviso(t){ let a = document.querySelector('.aviso'); if(!a){ a = document.createElement('div'); a.className='aviso'; document.body.appendChild(a); }
  a.textContent = t; a.style.display = 'block'; clearTimeout(a._t); a._t = setTimeout(() => a.style.display='none', 2500); }
async function api(ruta, cuerpo, token){
  const r = await fetch(ruta, { method: cuerpo ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  let d = {}; try { d = await r.json(); } catch(e){}
  return { ok: r.ok, status: r.status, d };
}
