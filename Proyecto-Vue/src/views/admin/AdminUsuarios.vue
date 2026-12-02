<script setup>
import { ref, computed } from 'vue'
import { db } from '@/store/db'

const vacio = () => ({ nombre: '', ci: '', correo: '', rol: '', facultadId: '' })

const mostrarModal = ref(false)
const form = ref(vacio())

// El edificio elegido define la facultad automáticamente
const facultadElegida = computed(() => db.facultades.find((f) => f.id === form.value.facultadId))

const grupos = computed(() => [
  { clave: 'docentes', titulo: '📋 Personal Docente', columnaEdificio: 'Edificio Asignado', usuarios: db.usuarios.filter((u) => u.rol === 'Docente') },
  { clave: 'secretarios', titulo: '🔑 Personal de Secretaría', columnaEdificio: 'Edificio Asignado (Control)', usuarios: db.usuarios.filter((u) => u.rol === 'Secretario/a') },
])

function cerrarModal() {
  mostrarModal.value = false
  form.value = vacio()
}

function guardarUsuario() {
  const ci = form.value.ci.trim()
  const correo = form.value.correo.trim()

  if (db.usuarios.some((u) => u.ci && u.ci.trim() === ci)) {
    alert('Ya existe un usuario registrado con esa cédula.')
    return
  }
  if (db.usuarios.some((u) => u.correo && u.correo.trim().toLowerCase() === correo.toLowerCase())) {
    alert('Ya existe un usuario registrado con ese correo electrónico.')
    return
  }
  const facultad = facultadElegida.value
  if (!facultad) {
    alert('Debes seleccionar un edificio válido.')
    return
  }

  db.usuarios.push({
    id: Date.now().toString(),
    nombre: form.value.nombre.trim(),
    ci,
    correo,
    rol: form.value.rol,
    facultad: facultad.nombre,
    edificio: facultad.edificio,
  })
  cerrarModal()
}

function eliminarUsuario(id) {
  db.usuarios = db.usuarios.filter((u) => u.id !== id)
}
</script>

<template>
  <header class="encabezado-principal">
    <h2>Gestión de Personal - Módulo Administrador</h2>
    <button class="boton-administracion" @click="mostrarModal = true">➕ Registrar Usuario</button>
  </header>

  <div v-for="g in grupos" :key="g.clave" class="contenedor-tablas bloque-separado">
    <h3>{{ g.titulo }}</h3>
    <table>
      <thead>
        <tr>
          <th>Nombre</th>
          <th>Cédula (CI)</th>
          <th>Facultad</th>
          <th>{{ g.columnaEdificio }}</th>
          <th>Acciones</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="u in g.usuarios" :key="u.id">
          <td>{{ u.nombre }}</td>
          <td>{{ u.ci }}</td>
          <td>{{ u.facultad || 'Sin facultad asignada' }}</td>
          <td>🏢 <strong>{{ u.edificio }}</strong></td>
          <td><button class="boton-eliminar" @click="eliminarUsuario(u.id)">❌</button></td>
        </tr>
        <tr v-if="g.usuarios.length === 0">
          <td colspan="5" class="celda-vacia">Sin registros.</td>
        </tr>
      </tbody>
    </table>
  </div>

  <!-- Ventana de registro directo por edificio -->
  <div v-if="mostrarModal" class="fondo-modal">
    <div class="tarjeta-modal">
      <h3>Datos personales</h3>
      <form @submit.prevent="guardarUsuario">
        <div class="campo-entrada">
          <label>Nombre</label>
          <input type="text" v-model="form.nombre" required />
        </div>
        <div class="campo-entrada">
          <label>CI</label>
          <input type="text" v-model="form.ci" inputmode="numeric" pattern="[0-9]{10}" maxlength="10" required />
        </div>
        <div class="campo-entrada">
          <label>Correo</label>
          <input type="email" v-model="form.correo" required />
        </div>
        <div class="campo-entrada">
          <label>Rol del Sistema</label>
          <select v-model="form.rol" required>
            <option value="" disabled>Seleccione un rol...</option>
            <option value="Docente">Docente</option>
            <option value="Secretario/a">Secretario/a</option>
          </select>
        </div>
        <div class="campo-entrada">
          <label>Asignar Edificio / Campus</label>
          <select v-model="form.facultadId" required>
            <option value="" disabled>Seleccione Edificio...</option>
            <option v-for="f in db.facultades" :key="f.id" :value="f.id">{{ f.edificio }}</option>
          </select>
        </div>
        <div class="campo-entrada">
          <label>Facultad asignada automáticamente</label>
          <input type="text" :value="facultadElegida?.nombre ?? ''" placeholder="Se completa al elegir el edificio" readonly required />
        </div>

        <div class="acciones-modal">
          <button type="button" class="btn-cancelar" @click="cerrarModal">Cancelar</button>
          <button type="submit" class="btn-confirmar">Aceptar</button>
        </div>
      </form>
    </div>
  </div>
</template>
