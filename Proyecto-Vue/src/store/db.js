import { reactive, watch, computed } from 'vue'

// Mismas claves de localStorage que usaba la versión original
const leer = (storage, clave, defecto) => {
  try {
    return JSON.parse(storage.getItem(clave)) ?? defecto
  } catch {
    return defecto
  }
}

export const ADMIN_CORREO = 'admin@uleam.edu.ec'

export const db = reactive({
  facultades: leer(localStorage, 'adminFacultades', []),
  usuarios: leer(localStorage, 'adminUsuarios', []),
  solicitudes: leer(localStorage, 'solicitudesJustificacion', []),
  adminClave: localStorage.getItem('adminContrasena') || 'admin1234',
  // La sesión vive en sessionStorage: cada pestaña tiene la suya
  // { rol: 'admin' | 'docente' | 'secretaria', id }
  sesion: leer(sessionStorage, 'sesion', null),
  // (se mantienen para compatibilidad: con localStorage los datos están listos al instante)
  listo: true,
  errorConexion: '',
})

// Cada vez que cambia algo, se guarda solo
const persistir = (storage, clave, getter) =>
  watch(getter, (v) => (v == null ? storage.removeItem(clave) : storage.setItem(clave, JSON.stringify(v))), { deep: true })

persistir(localStorage, 'adminFacultades', () => db.facultades)
persistir(localStorage, 'adminUsuarios', () => db.usuarios)
persistir(localStorage, 'solicitudesJustificacion', () => db.solicitudes)
persistir(sessionStorage, 'sesion', () => db.sesion)
watch(() => db.adminClave, (v) => localStorage.setItem('adminContrasena', v))

// Si otra pestaña cambia los datos, esta se actualiza sola
window.addEventListener('storage', (e) => {
  if (e.key === 'adminFacultades') db.facultades = leer(localStorage, e.key, [])
  if (e.key === 'adminUsuarios') db.usuarios = leer(localStorage, e.key, [])
  if (e.key === 'solicitudesJustificacion') db.solicitudes = leer(localStorage, e.key, [])
  if (e.key === 'adminContrasena') db.adminClave = e.newValue || 'admin1234'
})

export const esperarDatos = () => Promise.resolve()

// ---------- Escritura (devuelven true cuando se guardó) ----------
export const crearFacultad = (f) => { db.facultades.push(f); return true }
export const borrarFacultad = (id) => { db.facultades = db.facultades.filter((f) => f.id !== id); return true }

export const crearUsuario = (u) => { db.usuarios.push(u); return true }
export const borrarUsuario = (id) => { db.usuarios = db.usuarios.filter((u) => u.id !== id); return true }
export const guardarClaveUsuario = (id, clave) => {
  const u = db.usuarios.find((x) => x.id === id)
  if (!u) return false
  u.passwordPersonalizada = clave
  return true
}

export const crearSolicitud = (s) => { db.solicitudes.push(s); return true }
export const resolverSolicitud = (idSol, estadoSol) => {
  const s = db.solicitudes.find((x) => x.idSol === idSol)
  if (!s) return false
  s.estadoSol = estadoSol
  return true
}

// lista: [{ id, fecha, estado, observacion }]
export function registrarAsistencias(lista) {
  lista.forEach(({ id, fecha, estado, observacion = '' }) => {
    const d = db.usuarios.find((u) => u.id === id)
    if (!d) return
    if (!d.historialAsistencias) d.historialAsistencias = {}
    d.historialAsistencias[fecha] = { estado, observacion }
  })
  return true
}
export const registrarAsistencia = (id, fecha, estado, observacion = '') =>
  registrarAsistencias([{ id, fecha, estado, observacion }])

// ---------- Sesión ----------
export const usuarioActual = computed(() => {
  if (!db.sesion) return null
  if (db.sesion.rol === 'admin') return { nombre: 'Administrador' }
  return db.usuarios.find((u) => u.id === db.sesion.id) ?? null
})

export const iniciarSesion = (rol, id = null) => {
  db.sesion = { rol, id }
}
export const cerrarSesion = () => {
  db.sesion = null
}

// Devuelve { ok:true, rol:'admin' } | { ok:true, usuario } | { ok:false, campo, mensaje }
export function validarLogin(correo, clave) {
  const c = correo.trim().toLowerCase()
  const k = clave.trim()

  if (c === ADMIN_CORREO) {
    return k === db.adminClave
      ? { ok: true, rol: 'admin' }
      : { ok: false, campo: 'clave', mensaje: 'Contraseña de administrador incorrecta.' }
  }

  const usuario = db.usuarios.find((u) => u.correo && u.correo.toLowerCase() === c)
  if (!usuario) {
    return { ok: false, campo: 'correo', mensaje: 'El correo electrónico no se encuentra registrado.' }
  }
  // Clave temporal = cédula, hasta que el usuario configure la suya
  if (k !== (usuario.passwordPersonalizada || usuario.ci)) {
    return { ok: false, campo: 'clave', mensaje: 'Contraseña incorrecta.' }
  }
  return { ok: true, usuario }
}

// Devuelve un mensaje de error, o null si todo salió bien
export function cambiarClave(actual, nueva) {
  nueva = nueva.trim()
  if (nueva.length < 8) return 'La nueva contraseña debe tener un mínimo de 8 caracteres.'

  if (db.sesion?.rol === 'admin') {
    if (actual !== db.adminClave) return 'La contraseña actual es incorrecta.'
    db.adminClave = nueva
    return null
  }

  const u = usuarioActual.value
  if (!u) return 'Error interno: No se pudo localizar tu registro de usuario.'
  if (actual !== (u.passwordPersonalizada || u.ci)) return 'La contraseña actual es incorrecta.'
  u.passwordPersonalizada = nueva
  return null
}

// ---------- Asistencia ----------
export const estadoDelDia = (docente, fecha) =>
  docente.historialAsistencias?.[fecha] ?? { estado: 'Pendiente', observacion: '' }

// ---------- Fechas ----------
export const hoyISO = () => {
  const f = new Date()
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`
}
export const formatearFecha = (iso) => {
  if (!iso) return 'Sin fecha'
  const [a, m, d] = iso.split('-')
  return `${d}/${m}/${a}`
}