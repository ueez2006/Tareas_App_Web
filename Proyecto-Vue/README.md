# Proyecto ULEAM – Control de asistencia docente (Vue 3)

Migración del proyecto HTML/CSS/JS a **Vue 3** (Composition API con `<script setup>`), **Vue Router** y **Vite**.

## Cómo ejecutarlo

```bash
npm install
npm run dev
```

Abre la dirección que muestra la terminal (normalmente http://localhost:5173).

- Administrador: `admin@uleam.edu.ec` / `admin1234`
- Docentes y secretarios: los crea el administrador. La clave inicial es la cédula y se cambia en el primer ingreso.

Para generar la versión final: `npm run build` (queda en `dist/`).

## Estructura

```
src/
├─ main.js                  Arranque de la app
├─ App.vue                  Solo contiene <RouterView />
├─ router/index.js          Rutas y protección por rol
├─ store/db.js              Datos (facultades, usuarios, solicitudes, sesión) + localStorage
├─ assets/panel.css         Estilos compartidos de los tres paneles
├─ components/
│  ├─ PanelSidebar.vue      Barra lateral (perfil, cambiar clave, cerrar sesión)
│  └─ CambiarClaveModal.vue Modal de cambio de contraseña
└─ views/
   ├─ LoginView.vue         login.html + script.js
   ├─ admin/                admin_facultades.html, admin_usuarios.html + admin.js
   │  ├─ AdminLayout.vue
   │  ├─ AdminFacultades.vue
   │  └─ AdminUsuarios.vue
   ├─ DocenteView.vue       docente.html + docente.js
   └─ SecretariaView.vue    asistencia.html + secretaria.js
```

## Equivalencias con la versión anterior

| Antes | Ahora |
|---|---|
| `document.getElementById(...)` y `innerHTML` | `v-model`, `v-for`, `v-if` y `{{ }}` |
| `onclick="funcion()"` y `window.funcion = ...` | `@click="funcion"` |
| `style.display = 'flex' / 'none'` en modales | `v-if="mostrarModal"` |
| Varias páginas `.html` | Rutas de Vue Router |
| Tres CSS casi iguales | Un solo `panel.css` |
