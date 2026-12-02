<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { validarLogin, iniciarSesion } from '@/store/db'
import logo from '@/assets/Logo-Uleam.png'

const router = useRouter()

const correo = ref('')
const clave = ref('')
const verClave = ref(false)
const errorCorreo = ref('')
const errorClave = ref('')
const errorGeneral = ref('')

function acceder() {
  errorCorreo.value = errorClave.value = errorGeneral.value = ''

  const r = validarLogin(correo.value, clave.value)
  if (!r.ok) {
    if (r.campo === 'correo') errorCorreo.value = r.mensaje
    else errorClave.value = r.mensaje
    return
  }

  // 1. Administrador maestro
  if (r.rol === 'admin') {
    iniciarSesion('admin')
    alert('¡Acceso autorizado como Administrador!')
    router.replace('/admin/facultades')
    return
  }

  // 2. Usuarios registrados por el admin
  const usuario = r.usuario

  // Primer ingreso: hay que cambiar la clave temporal (la cédula)
  if (!usuario.passwordPersonalizada) {
    const nueva = prompt('Por seguridad institucional, configure una nueva contraseña privada (Mínimo 8 caracteres):')
    if (!nueva || nueva.trim().length < 8) {
      errorGeneral.value = 'Acceso denegado: Debe establecer una contraseña válida de mínimo 8 caracteres.'
      return
    }
    usuario.passwordPersonalizada = nueva.trim()
    alert('¡Contraseña actualizada exitosamente! Procesando tu ingreso seguro...')
  }

  // 3. Enrutamiento según el rol
  const rol = (usuario.rol || '').toLowerCase().trim()

  if (rol.includes('docente')) {
    iniciarSesion('docente', usuario.id)
    alert(`¡Bienvenido/a Docente: ${usuario.nombre}!`)
    router.replace('/docente')
    return
  }
  if (rol.includes('secretari')) {
    iniciarSesion('secretaria', usuario.id)
    alert(`¡Bienvenido/a al Módulo de Secretaría: ${usuario.nombre}!`)
    router.replace('/secretaria')
    return
  }

  errorGeneral.value = `Error interno: Tu rol (${usuario.rol}) no tiene una pantalla asignada.`
}
</script>

<template>
  <div class="pagina-login">
    <div class="contenedor">
      <form @submit.prevent="acceder">
        <div class="encabezado">
          <div class="contenedor-logo">
            <img :src="logo" alt="Logo de la ULEAM" class="logo-uleam" />
          </div>
          <h2>LOGIN</h2>
        </div>

        <div class="grupo-campos">
          <input type="email" v-model="correo" placeholder="Correo electrónico" />
          <span class="mensaje-error">{{ errorCorreo }}</span>
        </div>

        <div class="grupo-campos">
          <div class="contenedor-contrasena">
            <input :type="verClave ? 'text' : 'password'" v-model="clave" placeholder="Contraseña" />
            <button type="button" class="alternar-visibilidad-contrasena" title="Mostrar/Ocultar contraseña" @click="verClave = !verClave">
              {{ verClave ? '🙈' : '👁️' }}
            </button>
          </div>
          <span class="mensaje-error">{{ errorClave }}</span>
        </div>

        <button type="submit">Acceder</button>
      </form>
      <p v-if="errorGeneral" class="error-general">{{ errorGeneral }}</p>
    </div>
  </div>
</template>

<style scoped>
.pagina-login {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  background-color: rgb(255, 253, 253);
  min-height: 100vh;
  display: flex;
  justify-content: center;
  padding-top: 50px;
  box-sizing: border-box;
}

.contenedor {
  background-color: white;
  padding: 40px;
  position: relative;
  border-radius: 10px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
  width: 400px;
  height: fit-content;
}

.encabezado { display: flex; justify-content: center; gap: 15px; }

.contenedor-logo { position: absolute; top: 15px; left: 15px; margin: 0; }
.logo-uleam { max-width: 120px; width: 100%; height: auto; display: block; pointer-events: none; }

h2 {
  color: #E30613;
  font-size: 32px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 2px;
  margin: 0 0 20px 0;
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.1);
  position: relative;
  display: inline-block;
}
h2::after {
  content: '';
  position: absolute;
  bottom: -5px;
  left: 0;
  width: 40px;
  height: 4px;
  background-color: #E30613;
  border-radius: 2px;
}

.grupo-campos { margin-bottom: 30px; }
.mensaje-error { color: #dc2626; font-size: 13px; }
.error-general { color: red; }

input {
  width: 100%;
  padding: 15px;
  border: 1px solid #ddd;
  border-radius: 10px;
  box-sizing: border-box;
}

button {
  width: 100%;
  padding: 10px;
  background-color: #E30613;
  color: #ddd;
  border: none;
  border-radius: 5px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
  cursor: pointer;
  font-size: 16px;
}
button:hover { background-color: #860000; }

.contenedor-contrasena { position: relative; width: 100%; }
.contenedor-contrasena input { padding-right: 40px; }
.alternar-visibilidad-contrasena {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  background: none !important;
  border: none !important;
  box-shadow: none !important;
  color: #666;
  width: auto !important;
  padding: 0 !important;
  font-size: 18px;
  cursor: pointer;
}
</style>
