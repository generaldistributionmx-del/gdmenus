// Versión de internet: las páginas siguen pidiendo /api/... como en la compu,
// y aquí eso se convierte en llamadas a las funciones menu_* de Supabase.
(function(){
  const N = window.MENU_NUBE; // {url, key}
  const RPC = N.url + '/rest/v1/rpc/';
  const fetchOriginal = window.fetch.bind(window);

  async function rpc(fn, args){
    const r = await fetchOriginal(RPC + fn, { method: 'POST',
      headers: { apikey: N.key, Authorization: 'Bearer ' + N.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(args) });
    let d = null; try { d = await r.json(); } catch(e){}
    if(!r.ok) return { status: 500, d: { error: (d && d.message) || 'Sin conexión con el servidor' } };
    if(d && !Array.isArray(d) && d.error) return { status: d.status || 400, d: { error: d.error } };
    return { status: 200, d };
  }

  async function subirFoto(token, dataUrl){
    const t = await rpc('menu_dueno_ticket', { p_token: token });
    if(t.status !== 200) return t;
    const m = /^data:(image\/(jpeg|png|webp));base64,(.+)$/s.exec(dataUrl || '');
    if(!m) return { status: 400, d: { error: 'Foto no válida' } };
    const bytes = Uint8Array.from(atob(m[3]), c => c.charCodeAt(0));
    const ext = m[2] === 'jpeg' ? 'jpg' : m[2];
    const ruta = `${t.d.slug}/${t.d.ticket}.${ext}`;
    const r = await fetchOriginal(`${N.url}/storage/v1/object/menu-fotos/${ruta}`, { method: 'POST',
      headers: { apikey: N.key, Authorization: 'Bearer ' + N.key, 'Content-Type': m[1], 'x-upsert': 'false' }, body: bytes });
    if(!r.ok) return { status: 400, d: { error: 'No se pudo subir la foto' } };
    return { status: 200, d: { foto: `${N.url}/storage/v1/object/public/menu-fotos/${ruta}` } };
  }

  async function atender(ruta, metodo, cuerpo, token){
    const b = cuerpo || {};
    let m;
    if((m = /^\/api\/menu\/([a-z0-9-]+)$/.exec(ruta))) return rpc('menu_publico', { p_slug: m[1] });
    switch(ruta){
      case '/api/ip': return { status: 200, d: { ip: location.hostname, puerto: '' } };
      case '/api/cliente': return rpc('menu_cliente_guardar', { p_slug: b.slug, p_nombre: b.nombre || '', p_correo: b.correo || '', p_especiales: !!b.especiales });
      case '/api/dueno/clientes': return rpc('menu_dueno_clientes', { p_token: token });
      // pantalla de cocina
      case '/api/pedido': return rpc('menu_pedido_nuevo', { p_slug: b.slug, p: b });
      case '/api/pedido/ver': return rpc('menu_pedido_ver', { p_id: Number(b.id) || 0, p_clave: String(b.clave || '') });
      case '/api/cocina/entrar': return rpc('menu_cocina_entrar', { p_slug: b.slug, p_pin: b.pin });
      case '/api/cocina/lista': return rpc('menu_cocina_lista', { p_token: token });
      case '/api/cocina/estado': return rpc('menu_cocina_estado', { p_token: token, p_id: Number(b.id) || 0, p_estado: b.estado });
      case '/api/dueno/cocina': return rpc('menu_dueno_cocina', { p_token: token, p_prendida: !!b.prendida });
      case '/api/prospecto': return rpc('menu_prospecto_nuevo', { p: b });
      case '/api/admin/prospectos': return rpc('menu_admin_prospectos', { p_token: token });
      case '/api/admin/prospecto-visto': return rpc('menu_admin_prospecto_visto', { p_token: token, p_id: b.id, p_visto: !!b.visto });
      case '/api/dueno/entrar': return rpc('menu_dueno_entrar', { p_slug: b.slug, p_pin: b.pin });
      case '/api/dueno/menu': return rpc('menu_dueno_get', { p_token: token });
      case '/api/dueno/guardar': return rpc('menu_dueno_guardar', { p_token: token, p_d: b });
      case '/api/dueno/foto': return subirFoto(token, b.dataUrl);
      case '/api/dueno/cambiar-pin': return rpc('menu_dueno_cambiar_pin', { p_token: token, p_actual: b.actual, p_nuevo: b.nuevo });
      case '/api/admin/entrar': return rpc('menu_admin_entrar', { p_pin: b.pin });
      case '/api/admin/negocios': return rpc('menu_admin_lista', { p_token: token });
      case '/api/admin/negocio': return rpc('menu_admin_negocio', { p_token: token, p_slug: b.slug,
        p_activo: 'activo' in b ? !!b.activo : null, p_nota: 'nota' in b ? String(b.nota) : null });
      case '/api/admin/ficha': return rpc('menu_admin_ficha', { p_token: token, p_slug: b.slug, p_nombre: b.nombre || '', p_ficha: b.ficha || {} });
      case '/api/admin/nuevo': return rpc('menu_admin_nuevo', { p_token: token, p_slug: b.slug, p_nombre: b.nombre, p_pin: b.pin || '' });
      case '/api/admin/reset-pin': return rpc('menu_admin_reset_pin', { p_token: token, p_slug: b.slug, p_pin: b.pin || '' });
      case '/api/admin/cambiar-pin': return rpc('menu_admin_cambiar_pin', { p_token: token, p_actual: b.actual, p_nuevo: b.nuevo });
    }
    return { status: 404, d: { error: 'No encontrado' } };
  }

  window.fetch = async function(entrada, opciones){
    const url = typeof entrada === 'string' ? entrada : entrada.url;
    const ruta = url.startsWith(location.origin) ? url.slice(location.origin.length) : url;
    if(!ruta.startsWith('/api/')) return fetchOriginal(entrada, opciones);
    const o = opciones || {};
    const h = o.headers || {};
    const token = (h.Authorization || h.authorization || '').replace('Bearer ', '');
    let cuerpo = null; try { cuerpo = o.body ? JSON.parse(o.body) : null; } catch(e){}
    let res;
    try { res = await atender(ruta.split('?')[0], (o.method || 'GET').toUpperCase(), cuerpo, token); }
    catch(e){ res = { status: 500, d: { error: 'Sin conexión. Revisa el internet.' } }; }
    return new Response(JSON.stringify(res.d), { status: res.status, headers: { 'Content-Type': 'application/json' } });
  };
})();
