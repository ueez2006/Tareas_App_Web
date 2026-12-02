<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { cerrarSesion } from '@/store/db'
import CambiarClaveModal from './CambiarClaveModal.vue'
import logo from '@/assets/Logo-Uleam.png'

defineProps({
  nombre: { type: String, required: true },
  lineas: { type: Array, default: () => [] }, // textos pequeños bajo el nombre
})

const router = useRouter()
const mostrarClave = ref(false)

function salir() {
  if (confirm('¿Está seguro de que desea salir del sistema?')) {
    // primero navegamos, luego cerramos la sesión (así el panel no se queda sin datos a medio salir)
    router.replace('/login').then(cerrarSesion)
  }
}
</script>

<template>
  <aside class="barra-lateral">
    <div class="logo-barra-lateral">
      <img :src="logo" alt="Logo Uleam" class="imagen-logo-barra-lateral" />
    </div>

    <!-- Aquí cada panel pone sus propios enlaces -->
    <nav class="menu-barra-lateral">
      <slot />
    </nav>

    <div class="pie-barra-lateral">
      <div class="perfil-usuario">
        <span class="icono-usuario">👤</span>
        <div>
          <span class="nombre-usuario">{{ nombre }}</span>
          <small v-for="(linea, i) in lineas" :key="i">{{ linea }}</small>
        </div>
      </div>
      <div class="panel-acciones-usuario">
        <button type="button" class="btn-accion-barra-lateral btn-seguridad" @click="mostrarClave = true">🔒 Cambiar Clave</button>
        <button type="button" class="btn-accion-barra-lateral btn-cerrar-sesion" @click="salir">🚪 Cerrar Sesión</button>
      </div>
    </div>
  </aside>

  <CambiarClaveModal v-if="mostrarClave" @cerrar="mostrarClave = false" />
</template>
