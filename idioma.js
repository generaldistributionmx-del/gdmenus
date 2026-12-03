// Idioma del menú del cliente: inglés o español.
// Sale solo según el idioma del celular (español -> español; cualquier otro -> inglés)
// y el cliente lo puede cambiar con el botón "English / Español" (se recuerda en el cel).
// OJO: el pedido que le llega al negocio (WhatsApp / texto) SIEMPRE va en español,
// para que la cocina lo entienda. Aquí sólo se traduce lo que el cliente ve.
(function(){
  let lang = 'en';
  try{
    const g = localStorage.getItem('idioma-menu');
    lang = g === 'es' || g === 'en' ? g : (/^es\b/i.test(navigator.language || '') ? 'es' : 'en');
  }catch(e){ lang = /^es\b/i.test(navigator.language || '') ? 'es' : 'en'; }

  // Textos de la página (botones, avisos)
  const UI = {
    'Buscar platillo…': 'Search the menu…',
    'Todo': 'All',
    'Precios sujetos a cambio': 'Prices subject to change',
    '+ Agregar': '+ Add',
    'Agregar uno': 'Add one', 'Quitar uno': 'Remove one',
    'en tu pedido': 'in your order',
    'Ver mi pedido': 'View my order',
    'agregado': 'added',
    '¿De qué carne lo quieres?': 'Which meat would you like?',
    'Cancelar': 'Cancel',
    'Mi pedido': 'My order',
    'c/u': 'each',
    'Total': 'Total',
    'Más impuestos, si aplican.': 'Plus tax, if applicable.',
    'Pagas al recoger': 'Pay at pickup',
    '(efectivo o tarjeta en la caja).': '(cash or card at the register).',
    'Tu nombre': 'Your name',
    'Para saber de quién es el pedido': 'So we know whose order it is',
    'Tu correo electrónico (opcional)': 'Your email (optional)',
    'tucorreo@ejemplo.com': 'you@example.com',
    'Quiero recibir especiales y promociones por correo': 'Send me specials and promotions by email',
    'Para llevar': 'To go', 'Para comer aquí': 'Dine in',
    'Nota (opcional)': 'Note (optional)',
    'Ej. sin cebolla, salsa aparte': 'E.g. no onion, salsa on the side',
    'Enviar pedido por WhatsApp': 'Send order by WhatsApp',
    'Enviar por mensaje de texto': 'Send by text message',
    'Usa el que tengas. Los dos le llegan al restaurante.': 'Use whichever you have. Both go to the restaurant.',
    'Seguir viendo el menú': 'Keep browsing',
    'Vaciar': 'Clear',
    'Escribe tu nombre para tu pedido.': 'Please enter your name for your order.',
    'Ese correo no se ve bien. Revísalo o déjalo vacío.': "That email doesn't look right. Check it or leave it blank.",
    'No encontramos ese platillo.': "We couldn't find that item.",
    'Este menú no existe.': "This menu doesn't exist.",
    'Sin conexión. Intenta de nuevo.': 'No connection. Please try again.',
    'El menú no está disponible por el momento.': 'The menu is not available right now.',
    // pedido directo a la cocina
    'Tu teléfono': 'Your phone number',
    'Por si hay que avisarte algo': 'In case we need to reach you',
    'Enviar pedido': 'Send order',
    'Enviando…': 'Sending…',
    'Escribe tu teléfono de 10 números.': 'Please enter your 10-digit phone number.',
    'No se pudo mandar el pedido.': "Your order couldn't be sent.",
    'Mándalo por WhatsApp o mensaje de texto:': 'Send it by WhatsApp or text instead:',
    '¡Pedido recibido!': 'Order received!',
    'Tu número de pedido': 'Your order number',
    'Tu pedido': 'Your order',
    'Recibido': 'Received', 'Preparando': 'Preparing', '¡Listo para recoger!': 'Ready for pickup!',
    'Entregado': 'Picked up', 'Cancelado': 'Canceled',
    'Deja esta página abierta: aquí te avisamos cuando esté listo.': "Keep this page open — we'll show you here when it's ready.",
    'El restaurante no está recibiendo pedidos en línea ahorita. Llámales, por favor.': "The restaurant isn't taking online orders right now. Please give them a call.",
    'Ya mandaste varios pedidos. Espera unos minutos o llama al restaurante.': "You've sent several orders. Please wait a few minutes or call the restaurant.",
    'Hay muchos pedidos ahorita. Intenta en unos minutos o llama al restaurante.': "We're very busy right now. Try again in a few minutes or call the restaurant.",
    'Algo de tu pedido ya no está disponible. Revisa tu pedido.': 'Something in your order is no longer available. Please check your order.',
    'Una carne de tu pedido ya no está disponible. Revisa tu pedido.': 'A meat in your order is no longer available. Please check your order.',
    'Tu pedido está vacío.': 'Your order is empty.',
    'Sin conexión. Revisa el internet.': 'No connection. Check your internet.',
    'Sin conexión con el servidor': 'No connection. Please try again.',
    'Llamar': 'Call',
    'Cómo llegar': 'Directions',
    'Hecho al momento': 'Made to order',
  };

  // Comida: categorías, nombres, descripciones, carnes y horario.
  // Los nombres que los americanos ya conocen (Tacos, Burritos, Torta…) se dejan igual.
  const COMIDA = {
    // categorías
    'Clásicos': 'Classics', 'Tortas y birria': 'Tortas & Birria', 'Antojitos': 'Street Food',
    'Mariscos': 'Seafood', 'Botanas': 'Snacks', 'Bowls': 'Bowls', 'Extras': 'Sides', 'Bebidas': 'Drinks',
    // nombres
    'Torta regular': 'Torta (regular)', 'Tortísima': 'Tortísima (XL torta)', 'Quesa birria': 'Quesabirria',
    'Plato de birria': 'Birria plate', 'Tostada de carne': 'Meat tostada', 'Tostada de camarón': 'Shrimp tostada',
    'Cóctel de camarón': 'Shrimp cocktail', 'Tamales (combo)': 'Tamales (combo)', 'Esquite': 'Esquite (corn cup)',
    'Pizza de birria': 'Birria pizza', 'Arroz': 'Rice', 'Frijoles': 'Beans',
    'Agua fresca de Sandía': 'Watermelon agua fresca', 'Agua fresca de Horchata': 'Horchata',
    'Agua fresca de Mango': 'Mango agua fresca', 'Agua fresca de Piña': 'Pineapple agua fresca',
    'Agua fresca de Fresa': 'Strawberry agua fresca', 'Agua fresca de Jamaica': 'Hibiscus (Jamaica) agua fresca',
    'Agua fresca de Melón': 'Cantaloupe agua fresca', 'Agua fresca de Pepino': 'Cucumber agua fresca',
    // descripciones
    'Con la carne que escojas, cebolla y cilantro. Precio por pieza.': 'Your choice of meat, onion and cilantro. Price per taco.',
    'Grande, con carne, arroz, frijoles y verdura.': 'Large, with meat, rice, beans and veggies.',
    'Tortilla de harina con queso derretido y carne.': 'Flour tortilla with melted cheese and meat.',
    'Con frijoles, carne, lechuga, queso y crema. Precio por pieza.': 'Thick corn base with beans, meat, lettuce, cheese and sour cream. Price per piece.',
    'Rellenas de carne, lechuga y queso. Precio por pieza.': 'Stuffed corn pocket with meat, lettuce and cheese. Price per piece.',
    'Con carne, aguacate, jitomate y lechuga.': 'Mexican sandwich with meat, avocado, tomato and lettuce.',
    'La torta grande de la casa.': 'Our big house sandwich.',
    'Tacos dorados de birria con queso y consomé.': 'Crispy birria tacos with cheese and consommé for dipping.',
    'Birria en su caldo con tortillas.': 'Birria (slow-cooked beef) in its broth, with tortillas.',
    'Tortilla de harina con queso y carne. Precio por pieza.': 'Flour tortilla with cheese and meat. Price per piece.',
    'Con queso derretido y carne. Precio por pieza.': 'With melted cheese and meat. Price per piece.',
    'Con carne, lechuga, jitomate y queso.': 'Crispy tortilla with meat, lettuce, tomato and cheese.',
    'Camarón con pico de gallo y limón.': 'Shrimp with pico de gallo and lime.',
    'Torre de camarón y pulpo.': 'Tower of shrimp and octopus.',
    'Camarón, pepino, aguacate y salsa coctelera.': 'Shrimp, cucumber, avocado and cocktail sauce.',
    'Con carne asada, crema, queso y cebolla.': 'Tortilla chips in salsa with carne asada, sour cream, cheese and onion.',
    'Maruchan preparada con elote y chips.': 'Maruchan ramen loaded with corn and chips.',
    'Con carne, queso, pico de gallo y aguacate.': 'With meat, cheese, pico de gallo and avocado.',
    'Papa rellena con carne y queso.': 'Baked potato stuffed with meat and cheese.',
    'Duro preparado con lechuga, crema y salsa.': 'Crunchy wheat snack topped with lettuce, sour cream and salsa.',
    'Combo de tamales con crema y queso.': 'Tamales combo with sour cream and cheese.',
    'Tostitos preparados con todo.': 'Tostitos loaded with everything.',
    'Tostitos con ceviche de camarón y aguacate.': 'Tostitos with shrimp ceviche and avocado.',
    'Sabritas mix preparadas.': 'Loaded mixed chips.',
    'Elote en vaso con mayonesa, queso y chile.': 'Corn in a cup with mayo, cheese and chili.',
    'Elote, chipotle, quesos, carne asada y pico de gallo.': 'Corn, chipotle, cheeses, carne asada and pico de gallo.',
    'Arroz, frijoles, carne asada, elote y verdura.': 'Rice, beans, carne asada, corn and veggies.',
    'Arroz, frijoles, elote, aguacate y verdura.': 'Rice, beans, corn, avocado and veggies.',
    'Con birria, queso y consomé.': 'With birria, cheese and consommé.',
    'Orden de arroz.': 'Side of rice.', 'Orden de frijoles.': 'Side of beans.', 'Orden de guacamole.': 'Side of guacamole.',
    'Agua fresca natural de sandía.': 'Fresh watermelon drink.', 'Agua fresca natural de horchata.': 'Sweet rice & cinnamon drink.',
    'Agua fresca natural de mango.': 'Fresh mango drink.', 'Agua fresca natural de piña.': 'Fresh pineapple drink.',
    'Agua fresca natural de fresa.': 'Fresh strawberry drink.', 'Agua fresca natural de jamaica.': 'Hibiscus flower drink.',
    'Agua fresca natural de melón.': 'Fresh cantaloupe drink.', 'Agua fresca natural de pepino.': 'Fresh cucumber drink.',
    // carnes (el nombre se queda; va la explicación chiquita)
    'Asada': 'Asada (grilled steak)', 'Pollo': 'Pollo (chicken)', 'Adobada': 'Adobada (marinated pork)',
    'Birria': 'Birria (slow-cooked beef)', 'Chorizo': 'Chorizo (spicy sausage)', 'Lengua': 'Lengua (beef tongue)',
    'Tripa': 'Tripa (beef tripe)', 'Camarón': 'Camarón (shrimp)',
    // horario
    'Lun–Vie 10 am–7 pm': 'Mon–Fri 10 am–7 pm', 'Sáb 10 am–8 pm': 'Sat 10 am–8 pm', 'Dom 11 am–6 pm': 'Sun 11 am–6 pm',
  };

  // Lo que no esté en la lista se queda en español (por ej. si el dueño cambia una descripción).
  window.T = s => lang === 'en' ? (UI[s] || COMIDA[s] || s) : s;
  window.idioma = () => lang;
  window.cambiarIdioma = () => {
    lang = lang === 'en' ? 'es' : 'en';
    try{ localStorage.setItem('idioma-menu', lang); }catch(e){}
    document.documentElement.lang = lang;
  };
  document.documentElement.lang = lang;
})();
