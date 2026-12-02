<script setup>
import { ref, computed, watch } from 'vue'
import {
  db, usuarioActual as secretario, estadoDelDia, registrarAsistencia, registrarAsistencias,
  resolverSolicitud, formatearFecha, hoyISO,
} from '@/store/db'
import { feriados, cargarFeriados, infoDia } from '@/store/feriados'
import PanelSidebar from '@/components/PanelSidebar.vue'

const CLASE_ETIQUETA = {
  'Asistió': 'etiqueta-asistio',
  'No asistió': 'etiqueta-falta',
  'Justificado': 'etiqueta-justificado',
}
const FILTROS = ['todos', 'Asistió', 'No asistió', 'Justificado']

// ---------- Filtros ----------
const fecha = ref(hoyISO())
// Feriados del año de la fecha elegida (API Nager.Date)
watch(() => fecha.value.slice(0, 4), (a) => a && cargarFeriados(Number(a)), { immediate: true })

// Si la fecha es fin de semana o feriado, no se toma asistencia
const diaInfo = computed(() => infoDia(fecha.value))
const motivoDia = computed(() => diaInfo.value.motivo)

const busqueda = ref('')
const filtroEstado = ref('todos')

// Solo los docentes del mismo edificio que el secretario
const docentes = computed(() =>
  db.usuarios.filter(
    (u) =>
      u.rol?.toLowerCase().trim().includes('docente') &&
      u.edificio?.trim() === secretario.value?.edificio?.trim()
  )
)

// ---------- Borrador de asistencia (no se guarda hasta pulsar "Guardar") ----------
// Cada cambio se anota con la clave "fecha|idDocente", así no se pierde al cambiar de fecha.
const cambios = ref({})
const clave = (d, f = fecha.value) => `${f}|${d.id}`

// Lo que ya está guardado: sin registro cuenta como "asistió" (como en Moodle)
function desdeGuardado(d) {
  const reg = estadoDelDia(d, fecha.value)
  return {
    ausente: reg.estado === 'No asistió' || reg.estado === 'Justificado',
    justificado: reg.estado === 'Justificado',
    observacion: reg.observacion || '',
  }
}
const entrada = (d) => cambios.value[clave(d)] ?? desdeGuardado(d)
const estadoDe = (e) => (e.ausente ? (e.justificado ? 'Justificado' : 'No asistió') : 'Asistió')

function marcarAusente(d, ausente) {
  cambios.value[clave(d)] = { ausente, justificado: false, observacion: '' }
}
function marcarJustificado(d, justificado) {
  const e = entrada(d)
  cambios.value[clave(d)] = { ...e, justificado, observacion: justificado ? e.observacion : '' }
}
function cambiarMotivo(d, texto) {
  cambios.value[clave(d)] = { ...entrada(d), observacion: texto }
}

const filas = computed(() => {
  const texto = busqueda.value.toLowerCase().trim()
  return docentes.value
    .map((d) => {
      const e = entrada(d)
      return { docente: d, ...e, estado: estadoDe(e) }
    })
    .filter((f) => f.docente.nombre.toLowerCase().includes(texto))
    .filter((f) => filtroEstado.value === 'todos' || f.estado === filtroEstado.value)
})

// Resumen de todos los docentes del edificio (no solo los filtrados)
const resumen = computed(() => {
  const r = { 'Asistió': 0, 'No asistió': 0, 'Justificado': 0 }
  docentes.value.forEach((d) => { r[estadoDe(entrada(d))]++ })
  return r
})
const hayCambios = computed(() => Object.keys(cambios.value).some((k) => k.startsWith(fecha.value + '|')))
const sinRegistrar = computed(() =>
  fecha.value ? docentes.value.filter((d) => !d.historialAsistencias?.[fecha.value]).length : 0
)

function restablecer() {
  docentes.value.forEach((d) => { delete cambios.value[clave(d)] })
}

// Guarda a TODOS los docentes del edificio para la fecha elegida
async function guardarAsistencia() {
  if (!fecha.value) {
    alert('Seleccione una fecha antes de guardar la asistencia.')
    return
  }
  if (motivoDia.value) {
    alert(`El ${formatearFecha(fecha.value)} no es un día laborable (${motivoDia.value}). No se toma asistencia.`)
    return
  }
  if (docentes.value.length === 0) return
  const lista = docentes.value.map((d) => {
    const e = entrada(d)
    return { id: d.id, fecha: fecha.value, estado: estadoDe(e), observacion: e.justificado ? e.observacion.trim() : '' }
  })
  if (!(await registrarAsistencias(lista))) return // si falla, el borrador se conserva
  docentes.value.forEach((d) => { delete cambios.value[clave(d)] })
  alert(`Asistencia del ${formatearFecha(fecha.value)} guardada correctamente.`)
}

// ---------- Buzón de solicitudes ----------
const mostrarBuzon = ref(false)

const pendientes = computed(() => {
  const ids = docentes.value.map((d) => d.id)
  return db.solicitudes.filter((s) => ids.includes(s.idDocente) && s.estadoSol === 'Pendiente')
})

function procesarSolicitud(solicitud, nuevoEstado) {
  resolverSolicitud(solicitud.idSol, nuevoEstado)
  if (nuevoEstado === 'Aceptada') {
    registrarAsistencia(
      solicitud.idDocente,
      solicitud.fechaFalta,
      'Justificado',
      `Aceptada automáticamente vía buzón: ${solicitud.motivo}`
    )
    // si había un borrador para ese día, se descarta para mostrar lo guardado
    delete cambios.value[`${solicitud.fechaFalta}|${solicitud.idDocente}`]
  }
}
</script>

<template>
  <div v-if="secretario" class="panel-app">
    <div class="contenedor-panel">
      <PanelSidebar
        :nombre="secretario.nombre"
        :lineas="[`🏢 Edificio: ${secretario.edificio}`, `Facultad: ${secretario.facultad}`]"
      >
        <div class="elemento-menu router-link-active">📋 Tomar Asistencia</div>
      </PanelSidebar>

      <main class="contenido-principal">
        <section class="fila-superior">
          <div class="cuadro-leyenda">
            <div>✔️ <strong>Asistió</strong></div>
            <div>≡ <strong>Justificado</strong></div>
            <div>❌ <strong>No asistió</strong></div>
          </div>
          <div class="carrusel-meses">
            <label for="filtro-fecha-dia">Fecha:</label>
            <input type="date" id="filtro-fecha-dia" class="campo-fecha" v-model="fecha" />
          </div>
        </section>

        <section class="barra-filtros">
          <input type="text" v-model="busqueda" placeholder="🔍 Buscar docente por nombre..." />
          <div class="filtros-botones">
            <button
              v-for="f in FILTROS"
              :key="f"
              class="btn-filtro"
              :class="{ activo: filtroEstado === f }"
              @click="filtroEstado = f"
            >
              {{ f === 'todos' ? 'Todos' : f }}
            </button>
            <button type="button" class="btn-buzon-flotante" title="Ver Solicitudes" @click="mostrarBuzon = true">
              📥 Solicitudes
              <span v-if="pendientes.length" class="badge-notificacion">{{ pendientes.length }}</span>
            </button>
          </div>
        </section>

        <p v-if="feriados.error" class="aviso sin-pegar">{{ feriados.error }}</p>

        <div v-if="motivoDia" class="aviso-no-laborable">
          <h3>🚫 Día no laborable</h3>
          <p>
            {{ formatearFecha(fecha) }}: <strong>{{ motivoDia }}</strong>.
            No se toma asistencia este día, elige otra fecha.
          </p>
        </div>

        <template v-else>
        <div class="contenedor-tablas">
          <table>
            <thead>
              <tr>
                <th class="col-check">Faltó</th>
                <th>Nombre</th>
                <th>Cédula (CI)</th>
                <th>Estado</th>
                <th>Justificación</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="f in filas" :key="f.docente.id" :class="{ 'fila-ausente': f.ausente }">
                <td class="col-check">
                  <input
                    type="checkbox"
                    :checked="f.ausente"
                    title="Marcar como no asistió"
                    @change="marcarAusente(f.docente, $event.target.checked)"
                  />
                </td>
                <td><strong>{{ f.docente.nombre }}</strong></td>
                <td>{{ f.docente.ci }}</td>
                <td><span class="etiqueta-estado" :class="CLASE_ETIQUETA[f.estado]">{{ f.estado }}</span></td>
                <td>
                  <div class="justificacion">
                    <label :class="{ inactivo: !f.ausente }">
                      <input
                        type="checkbox"
                        :checked="f.justificado"
                        :disabled="!f.ausente"
                        @change="marcarJustificado(f.docente, $event.target.checked)"
                      />
                      Justificar
                    </label>
                    <input
                      type="text"
                      class="input-motivo"
                      :value="f.observacion"
                      :disabled="!f.justificado"
                      placeholder="Motivo de la justificación"
                      @input="cambiarMotivo(f.docente, $event.target.value)"
                    />
                  </div>
                </td>
              </tr>
              <tr v-if="filas.length === 0">
                <td colspan="5" class="celda-vacia">No hay docentes que coincidan en este edificio.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Guardado al final, como en Moodle -->
        <div class="barra-guardado">
          <div>
            <div class="resumen-asistencia">
              <span>✔️ Asistieron: <strong>{{ resumen['Asistió'] }}</strong></span>
              <span>❌ No asistieron: <strong>{{ resumen['No asistió'] }}</strong></span>
              <span>≡ Justificados: <strong>{{ resumen['Justificado'] }}</strong></span>
            </div>
            <div v-if="hayCambios" class="aviso">Tienes cambios sin guardar.</div>
            <div v-else-if="sinRegistrar > 0" class="aviso">
              {{ sinRegistrar }} docente(s) aún sin registrar en esta fecha. Aparecen como "Asistió" hasta que guardes.
            </div>
          </div>
          <div class="fila-botones">
            <button type="button" class="btn-cancelar" :disabled="!hayCambios" @click="restablecer">Restablecer</button>
            <button type="button" class="btn-guardar-asistencia" @click="guardarAsistencia">💾 Guardar asistencia</button>
          </div>
        </div>
        </template>
      </main>
    </div>

    <!-- Modal: buzón de solicitudes pendientes -->
    <div v-if="mostrarBuzon" class="fondo-modal">
      <div class="tarjeta-modal-buzon">
        <div class="encabezado-modal-buzon">
          <h3>📥 Solicitudes Pendientes de Revisión</h3>
          <button class="btn-cerrar-buzon" @click="mostrarBuzon = false">❌ Cerrar</button>
        </div>
        <div class="cuerpo-modal-buzon">
          <table>
            <thead>
              <tr>
                <th>Docente</th>
                <th>Fecha</th>
                <th>Motivo Enviado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="s in pendientes" :key="s.idSol">
                <td><strong>{{ s.nombreDocente }}</strong></td>
                <td>📅 {{ formatearFecha(s.fechaFalta) }}</td>
                <td><p class="texto-motivo" :title="s.motivo">{{ s.motivo }}</p></td>
                <td>
                  <div class="fila-botones">
                    <button class="btn-accion-solicitud btn-aceptar" @click="procesarSolicitud(s, 'Aceptada')">✔️ Aceptar</button>
                    <button class="btn-accion-solicitud btn-denegar" @click="procesarSolicitud(s, 'Denegada')">❌ Denegar</button>
                  </div>
                </td>
              </tr>
              <tr v-if="pendientes.length === 0">
                <td colspan="4" class="celda-vacia ok">🎉 ¡Buzón limpio! No hay peticiones pendientes.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>