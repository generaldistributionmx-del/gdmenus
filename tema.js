// Colores propios de cada negocio. datos.tema = {fondo, tarjeta, borde, acento, titulo, precio, texto, fuente_titulo}
function aplicarTema(t){
  if(!t) return;
  const r = document.documentElement.style, ok = v => /^#[0-9a-fA-F]{6}$/.test(v || '');
  const mapa = { fondo: '--fondo', tarjeta: '--tarjeta', borde: '--borde', acento: '--rojo', titulo: '--crema', precio: '--precio', texto: '--texto' };
  Object.entries(mapa).forEach(([k, v]) => { if(ok(t[k])) r.setProperty(v, t[k]); });
  if(ok(t.fondo)) document.body.style.background = t.fondo;
  const fuentes = ['Rye', 'Oswald', 'Bebas Neue', 'Pacifico', 'Lobster', 'Montserrat', 'Playfair Display'];
  if(fuentes.includes(t.fuente_titulo)){
    if(!['Rye', 'Oswald'].includes(t.fuente_titulo)){
      const l = document.createElement('link'); l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=' + t.fuente_titulo.replace(/ /g, '+') + '&display=swap';
      document.head.appendChild(l);
    }
    const s = document.createElement('style'); s.textContent = `.titulo{font-family:'${t.fuente_titulo}',serif !important}`;
    document.head.appendChild(s);
  }
}
