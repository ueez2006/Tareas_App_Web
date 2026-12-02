import { createRouter, createWebHashHistory } from 'vue-router'
import { db } from '@/store/db'

const routes = [
  { path: '/', redirect: '/login' },
  { path: '/login', component: () => import('@/views/LoginView.vue') },
  {
    path: '/admin',
    component: () => import('@/views/admin/AdminLayout.vue'),
    meta: { rol: 'admin' },
    redirect: '/admin/facultades',
    children: [
      { path: 'facultades', component: () => import('@/views/admin/AdminFacultades.vue') },
      { path: 'usuarios', component: () => import('@/views/admin/AdminUsuarios.vue') },
    ],
  },
  { path: '/docente', component: () => import('@/views/DocenteView.vue'), meta: { rol: 'docente' } },
  { path: '/secretaria', component: () => import('@/views/SecretariaView.vue'), meta: { rol: 'secretaria' } },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

// Protege las rutas: hay que haber iniciado sesión con el rol correcto
router.beforeEach((to) => {
  const rol = to.matched.find((r) => r.meta.rol)?.meta.rol
  if (!rol) return
  const s = db.sesion
  const valida = s && s.rol === rol && (rol === 'admin' || db.usuarios.some((u) => u.id === s.id))
  if (!valida) return '/login'
})

export default router
