<script setup>
import { ref } from 'vue'
import { db } from '@/store/db'

const mostrarModal = ref(false)
const nombre = ref('')
const edificio = ref('')
const carreraTemporal = ref('')
const carreras = ref([])

function cerrarModal() {
  mostrarModal.value = false
  nombre.value = ''
  edificio.value = ''
  carreraTemporal.value = ''
  carreras.value = []
}

function agregarCarrera() {
  const c = carreraTemporal.value.trim()
  if (!c) return
  carreras.value.push(c)
  carreraTemporal.value = ''
}

function guardarFacultad() {
  if (carreras.value.length === 0) {
    alert('Debes añadir al menos una carrera a la facultad antes de guardarla.')
    return
  }
  db.facultades.push({
    id: Date.now().toString(),
    nombre: nombre.value.trim(),
    edificio: edificio.value.trim(),
    carreras: [...carreras.value],
  })
  cerrarModal()
}

function eliminarFacultad(id) {
  db.facultades = db.facultades.filter((f) => f.id !== id)
}
</script>

<template>
  <header class="encabezado-principal">
    <h2>Gestión de Facultades e Infraestructura</h2>
    <button class="boton-administracion" @click="mostrarModal = true">➕ Crear Facultad</button>
  </header>

  <div class="contenedor-tablas">
    <table>
      <thead>
        <tr>
          <th>Facultad</th>
          <th>Edificio / Campus</th>
          <th>Carreras Ofertadas</th>
          <th>Acciones</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="f in db.facultades" :key="f.id">
          <td><strong>{{ f.nombre }}</strong></td>
          <td>{{ f.edificio }}</td>
          <td>{{ f.carreras.join(', ') }}</td>
          <td><button class="boton-eliminar" @click="eliminarFacultad(f.id)">❌</button></td>
        </tr>
        <tr v-if="db.facultades.length === 0">
          <td colspan="4" class="celda-vacia">Aún no hay facultades registradas.</td>
        </tr>
      </tbody>
    </table>
  </div>

  <!-- Modal de facultad con agregador dinámico de carreras -->
  <div v-if="mostrarModal" class="fondo-modal">
    <div class="tarjeta-modal">
      <h3>Crear Nueva Facultad</h3>
      <form @submit.prevent="guardarFacultad">
        <div class="campo-entrada">
          <label>Nombre de la Facultad</label>
          <input type="text" v-model="nombre" placeholder="Ej: FCVT" required />
        </div>
        <div class="campo-entrada">
          <label>Edificio Asignado</label>
          <input type="text" v-model="edificio" placeholder="Ej: Edificio B16" required />
        </div>

        <div class="campo-entrada">
          <label>Añadir Carreras de la Facultad</label>
          <div class="campo-con-boton">
            <input type="text" v-model="carreraTemporal" placeholder="Ej: Software" @keydown.enter.prevent="agregarCarrera" />
            <button type="button" class="btn-secundario" @click="agregarCarrera">➕</button>
          </div>
          <ul class="lista-temporal">
            <li v-for="(c, i) in carreras" :key="i">{{ c }}</li>
          </ul>
        </div>

        <div class="acciones-modal">
          <button type="button" class="btn-cancelar" @click="cerrarModal">Cancelar</button>
          <button type="submit" class="btn-confirmar">Aceptar</button>
        </div>
      </form>
    </div>
  </div>
</template>
