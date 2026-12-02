<script setup>
import { ref, computed, watch } from 'vue'
import { db, usuarioActual as docente, crearSolicitud, formatearFecha, hoyISO } from '@/store/db'
import { feriados, cargarFeriados, infoDia } from '@/store/feriados'
import PanelSidebar from '@/components/PanelSidebar.vue'

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

// Cómo se ve cada estado en el calendario
const VISUAL = {
  'Asistió': { clase: 'estado-asistio', icono: '✔️' },
  'No asistió': { clase: 'estado-falta', icono: '❌' },
  'Justificado': { clase: 'estado-justificado', icono: '≡' },
}
const CLASE_BADGE = { Pendiente: 'badge-pendiente', Aceptada: 'badge-aceptada', Denegada: 'badge-denegada' }

// ---------- Calendario ----------
const hoy = new Date()
const anio = ref(hoy.getFullYear())
const mes = ref(hoy.getMonth())

// Trae los feriados del año que se está viendo
watch(anio, (a) => cargarFeriados(a), { immediate: true })

const etiquetaMes = computed(() => `${MESES[mes.value]} ${anio.value}`)

// null = celda vacía antes del día 1
const celdas = computed(() => {
  const primerDia = new Date(anio.value, mes.value, 1).getDay()
  const totalDias = new Date(anio.value, mes.value + 1, 0).getDate()
  const historial = docente.value?.historialAsistencias ?? {}

  const lista = Array.from({ length: primerDia }, () => null)
  for (let dia = 1; dia <= totalDias; dia++) {
    const clave = `${anio.value}-${String(mes.value + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
    const info = infoDia(clave)
    lista.push({
      dia,
      clave,
      estado: historial[clave]?.estado ?? 'Sin Registro',
      finDeSemana: info.finDeSemana,
      feriado: info.feriado,
    })
  }
  return lista
})

function claseCelda(celda) {
  if (!celda) return 'vacia'
  if (celda.feriado) return 'no-laborable feriado'
  if (celda.finDeSemana) return 'no-laborable'
  return VISUAL[celda.estado]?.clase
}

function cambiarMes(dir) {
  mes.value += dir
  if (mes.value < 0) { mes.value = 11; anio.value-- }
  else if (mes.value > 11) { mes.value = 0; anio.value++ }
}

// ---------- Solicitud de justificación / permiso anticipado ----------
const mostrarSolicitud = ref(false)
const esAnticipado = ref(false)
const fechaFalta = ref('')      // fecha fija cuando se justifica una falta
const fechaFutura = ref('')     // fecha elegida cuando es permiso anticipado
const motivo = ref('')
const hoyStr = hoyISO()

// Si el permiso es para otro año, también se cargan sus feriados
watch(fechaFutura, (f) => f && cargarFeriados(Number(f.slice(0, 4))))

function abrirSolicitud(fecha, anticipado) {
  esAnticipado.value = anticipado
  fechaFalta.value = fecha ?? ''
  fechaFutura.value = anticipado ? hoyStr : ''
  mostrarSolicitud.value = true
}

function cerrarSolicitud() {
  mostrarSolicitud.value = false
  motivo.value = ''
  fechaFutura.value = ''
}

function enviarSolicitud() {
  const fecha = esAnticipado.value ? fechaFutura.value : fechaFalta.value
  const texto = motivo.value.trim()
  if (!fecha || !texto) {
    alert('Por favor complete todos los campos requeridos.')
    return
  }
  const info = infoDia(fecha)
  if (info.finDeSemana || info.feriado) {
    alert(`El ${formatearFecha(fecha)} no es un día laborable (${info.motivo}).`)
    return
  }
  crearSolicitud({
    idSol: 'sol_' + Date.now(),
    idDocente: docente.value.id,
    nombreDocente: docente.value.nombre,
    fechaFalta: fecha,
    motivo: (esAnticipado.value ? '[PERMISO PREVIO] ' : '') + texto,
    estadoSol: 'Pendiente',
  })
  alert('¡Solicitud registrada correctamente! Fue enviada a Secretaría para su revisión.')
  cerrarSolicitud()
}

// ---------- Buzón: mis solicitudes ----------
const mostrarBuzon = ref(false)
const misSolicitudes = computed(() =>
  db.solicitudes.filter((s) => s.idDocente === docente.value?.id).slice().reverse()
)
</script>

<template>
  <div v-if="docente" class="panel-app">
    <div class="contenedor-panel">
      <PanelSidebar
        :nombre="docente.nombre"
        :lineas="[`🏢 Edificio: ${docente.edificio}`, `Facultad: ${docente.facultad}`]"
      >
        <div class="elemento-menu router-link-active">📅 Mi Asistencia</div>
      </PanelSidebar>

      <main class="contenido-principal">
        <header class="encabezado-bienvenida">
          <div>
            <h2>Bienvenido/a, {{ docente.nombre }}</h2>
            <small class="subtitulo">Control de asistencia y solicitudes académicas</small>
          </div>
          <div class="acciones-encabezado">
            <button type="button" class="btn-permiso-anticipado" @click="abrirSolicitud(null, true)">
              ➕ Pedir Permiso Anticipado
            </button>
            <button type="button" class="btn-buzon-flotante" title="Ver estado de solicitudes" @click="mostrarBuzon = true">
              📥 Mis Solicitudes <span class="badge-notificacion">{{ misSolicitudes.length }}</span>
            </button>
          </div>
        </header>

        <div class="barra-superior-leyenda">
          <div class="cuadro-leyenda">
            <div class="item-leyenda">✔️ <strong>Asistió</strong></div>
            <div class="item-leyenda">≡ <strong>Justificado</strong></div>
            <div class="item-leyenda">❌ <strong>No asistió</strong></div>
            <div class="item-leyenda">▨ <strong>Fin de semana / feriado</strong></div>
          </div>
          <p v-if="feriados.error" class="aviso">{{ feriados.error }}</p>
        </div>

        <div class="tarjeta-calendario">
          <div class="cabecera-calendario">
            <button class="btn-mes-nav" @click="cambiarMes(-1)">◀ Anterior</button>
            <h3>{{ etiquetaMes }}</h3>
            <button class="btn-mes-nav" @click="cambiarMes(1)">Siguiente ▶</button>
          </div>

          <div class="dias-semana">
            <div>Dom</div><div>Lun</div><div>Mar</div><div>Mié</div><div>Jue</div><div>Vie</div><div>Sáb</div>
          </div>

          <div class="dias-cuadricula">
            <div
              v-for="(celda, i) in celdas"
              :key="i"
              class="dia-celda"
              :class="claseCelda(celda)"
              :title="celda?.feriado || ''"
            >
              <template v-if="celda">
                <span class="numero-dia">{{ celda.dia }}</span>
                <!-- Fines de semana y feriados no llevan asistencia -->
                <span v-if="celda.feriado" class="nombre-feriado">{{ celda.feriado }}</span>
                <template v-else-if="!celda.finDeSemana">
                  <span v-if="VISUAL[celda.estado]" class="icono-estado">{{ VISUAL[celda.estado].icono }}</span>
                  <button
                    v-if="celda.estado === 'No asistió'"
                    type="button"
                    class="btn-solicitar-justificacion"
                    @click.stop="abrirSolicitud(celda.clave, false)"
                  >
                    Justificar
                  </button>
                </template>
              </template>
            </div>
          </div>
        </div>
      </main>
    </div>

    <!-- Modal: enviar justificación / permiso anticipado -->
    <div v-if="mostrarSolicitud" class="fondo-modal">
      <div class="tarjeta-modal-formulario">
        <div class="encabezado-modal">
          <h3>{{ esAnticipado ? 'Solicitar Permiso Anticipado' : 'Enviar Justificación de Falta' }}</h3>
          <span class="badge-fecha-solicitud">
            Fecha: {{ esAnticipado ? 'Por seleccionar' : formatearFecha(fechaFalta) }}
          </span>
        </div>

        <form @submit.prevent="enviarSolicitud">
          <div v-if="esAnticipado" class="campo-entrada">
            <label for="fecha-permiso-futuro">Seleccionar Fecha del Permiso</label>
            <input type="date" id="fecha-permiso-futuro" v-model="fechaFutura" :min="hoyStr" />
          </div>

          <div class="campo-entrada">
            <label for="motivo-ausencia">Motivo de la Ausencia / Solicitud</label>
            <textarea id="motivo-ausencia" v-model="motivo" rows="4" placeholder="Proporcione una razón detallada..." required></textarea>
          </div>

          <div class="campo-entrada">
            <label for="archivo-adjunto">Documentos de Soporte (Opcional)</label>
            <input type="file" id="archivo-adjunto" accept=".pdf,.png,.jpg,.jpeg" />
            <small class="texto-ayuda">Adjunte certificado médico, citación u oficio formal.</small>
          </div>

          <div class="acciones-modal">
            <button type="button" class="btn-cancelar" @click="cerrarSolicitud">Cancelar</button>
            <button type="submit" class="btn-confirmar">Enviar Solicitud</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal: buzón de solicitudes enviadas -->
    <div v-if="mostrarBuzon" class="fondo-modal">
      <div class="tarjeta-modal-buzon">
        <div class="encabezado-modal-buzon">
          <h3>📥 Mis Solicitudes Enviadas a Secretaría</h3>
          <button class="btn-cerrar-buzon" @click="mostrarBuzon = false">❌ Cerrar</button>
        </div>
        <div class="cuerpo-modal-buzon">
          <table>
            <thead>
              <tr>
                <th>Fecha Falta / Permiso</th>
                <th>Motivo Enviado</th>
                <th>Estado de Revisión</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="s in misSolicitudes" :key="s.idSol">
                <td>📅 <strong>{{ formatearFecha(s.fechaFalta) }}</strong></td>
                <td><p class="texto-motivo" :title="s.motivo">{{ s.motivo }}</p></td>
                <td><span class="badge-estado-sol" :class="CLASE_BADGE[s.estadoSol]">{{ s.estadoSol }}</span></td>
              </tr>
              <tr v-if="misSolicitudes.length === 0">
                <td colspan="3" class="celda-vacia">No has enviado solicitudes aún.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>