<script setup>
import { ref } from 'vue'
import { cambiarClave } from '@/store/db'

const emit = defineEmits(['cerrar'])

const actual = ref('')
const nueva = ref('')
const verActual = ref(false)
const verNueva = ref(false)

function enviar() {
  const error = cambiarClave(actual.value, nueva.value)
  if (error) {
    alert(error)
    return
  }
  alert('¡Contraseña actualizada exitosamente!')
  emit('cerrar')
}
</script>

<template>
  <div class="fondo-modal">
    <div class="tarjeta-modal estrecha">
      <h3>Cambiar Contraseña</h3>
      <form @submit.prevent="enviar">
        <div class="campo-entrada">
          <label>Contraseña Actual</label>
          <div class="campo-clave">
            <input :type="verActual ? 'text' : 'password'" v-model="actual" required />
            <button type="button" class="btn-ojo" title="Mostrar/Ocultar contraseña" @click="verActual = !verActual">
              {{ verActual ? '🙈' : '👁️' }}
            </button>
          </div>
        </div>
        <div class="campo-entrada">
          <label>Nueva Contraseña (Mín. 8 caracteres)</label>
          <div class="campo-clave">
            <input :type="verNueva ? 'text' : 'password'" v-model="nueva" required />
            <button type="button" class="btn-ojo" title="Mostrar/Ocultar contraseña" @click="verNueva = !verNueva">
              {{ verNueva ? '🙈' : '👁️' }}
            </button>
          </div>
        </div>
        <div class="acciones-modal">
          <button type="button" class="btn-cancelar" @click="emit('cerrar')">Cancelar</button>
          <button type="submit" class="btn-confirmar rojo">Actualizar</button>
        </div>
      </form>
    </div>
  </div>
</template>
