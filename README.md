# Machogolf

PWA para apuntar tarjetas y estadísticas de golf hoyo a hoyo, pensada para usar con una mano y legible a pleno sol. Funciona sin cobertura y guarda todo en el propio dispositivo (`localStorage`).

## Comandos

```bash
npm install          # dependencias
npm run dev          # desarrollo en http://localhost:5173/golf-tracker-app/
npm test             # tests de la lógica de golf (hándicap, Stableford, estadísticas)
npm run build        # compila en dist/ con el service worker
npm run preview      # sirve dist/ para probar el modo sin conexión
npm run generate-icons        # regenera los iconos si cambias branding/machogolf-original.jpg
```

## Publicar en GitHub Pages

1. Crea el repositorio `golf-tracker-app` en GitHub y sube el código a la rama `main`.
2. En el repositorio: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Cada push a `main` publica la app en `https://celsoelorz.github.io/golf-tracker-app/`
   (workflow en `.github/workflows/deploy.yml`).

Si el repositorio se llama de otra forma, cambia `BASE` en `vite.config.ts`.

## Instalar en iPhone / iPad

1. Abre la URL publicada en **Safari**.
2. Botón Compartir → **Añadir a pantalla de inicio**.
3. Abre siempre la app desde ese icono: guarda sus datos aparte de Safari.

Cuando publiques una versión nueva, la app se actualiza sola la siguiente vez que la abras con conexión.

## Datos

- Todo vive en `localStorage` del dispositivo (unos 5 MB en iOS). Exporta una copia desde **Ajustes → Copia de seguridad** de vez en cuando y antes de cambiar de móvil.
- Claves: `golf:settings`, `golf:courses`, `golf:players`, `golf:rounds`, `golf:active-round` (la ronda en juego, que se guarda en cada toque) y `golf:meta` (versión del esquema para migraciones).

## Estructura

```
src/
├── types/golf.ts      modelo de datos
├── domain/            lógica pura: hándicap WHS, puntuación, estadísticas, rondas, campos
├── storage/           localStorage, migraciones y copias de seguridad
├── state/             estado global (useGolfStore) y acciones
├── lib/               navegación por hash, formato, colores, IDs
├── components/        botones, selectores +/−, tarjeta, resumen…
└── screens/           Inicio, Hoyo, Tarjeta, Nueva ronda, Campos, Jugadores, Estadísticas, Ajustes
```

## Icono

El logo original está en `branding/machogolf-original.jpg`. `npm run generate-icons` rellena sus esquinas blancas (iOS redondea el icono por su cuenta) y genera en `public/` el icono de iPhone, los de Android y el favicon. Si cambias el logo con la app ya instalada en el iPhone, bórrala de la pantalla de inicio y vuelve a añadirla: iOS guarda el icono al instalar.
