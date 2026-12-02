import { reactive } from 'vue'

// API pública y gratuita de feriados (sin clave): https://date.nager.at
const PAIS = 'EC'
const CLAVE = 'feriadosNager'
const DIAS_VALIDEZ = 30 // pasado este tiempo se vuelve a consultar la API

const leerCache = () => {
  try {
    return JSON.parse(localStorage.getItem(CLAVE)) ?? {}
  } catch {
    return {}
  }
}

// porAnio: { 2026: { ts, lista: [{ fecha: '2026-01-01', nombre: 'Año Nuevo' }] } }
export const feriados = reactive({ porAnio: leerCache(), error: '' })

const consultando = new Set()
const esFeriadoReal = (h) =>
  !Array.isArray(h.types) || h.types.length === 0 || h.types.some((t) => ['Public', 'Bank', 'Authorities'].includes(t))

// Trae los feriados de un año desde la API (y los guarda para no repetir la consulta)
export async function cargarFeriados(anio) {
  if (!anio) return
  const guardado = feriados.porAnio[anio]
  const vigente = guardado && Date.now() - guardado.ts < DIAS_VALIDEZ * 24 * 60 * 60 * 1000
  if (vigente || consultando.has(anio)) return

  consultando.add(anio)
  try {
    const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${anio}/${PAIS}`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const datos = await res.json()
    feriados.porAnio[anio] = {
      ts: Date.now(),
      lista: datos.filter(esFeriadoReal).map((h) => ({ fecha: h.date, nombre: h.localName || h.name })),
    }
    localStorage.setItem(CLAVE, JSON.stringify(feriados.porAnio))
    feriados.error = ''
  } catch (e) {
    console.error('No se pudieron cargar los feriados:', e)
    // si ya había datos guardados de antes, se siguen usando
    if (!guardado) feriados.error = 'No se pudieron cargar los feriados. Por ahora solo se bloquean los fines de semana.'
  } finally {
    consultando.delete(anio)
  }
}

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

// Información de un día 'AAAA-MM-DD': { finDeSemana, feriado, motivo }
// motivo = nombre del feriado, o 'Sábado'/'Domingo', o null si es un día laborable
export function infoDia(iso) {
  if (!iso) return { finDeSemana: false, feriado: null, motivo: null }
  const [a, m, d] = iso.split('-').map(Number)
  const dia = new Date(a, m - 1, d).getDay()
  const finDeSemana = dia === 0 || dia === 6
  const feriado = feriados.porAnio[a]?.lista.find((h) => h.fecha === iso)?.nombre ?? null
  return { finDeSemana, feriado, motivo: feriado || (finDeSemana ? DIAS[dia] : null) }
}