<script setup>
import PanelSidebar from '@/components/PanelSidebar.vue'
</script>

<template>
  <div class="panel-app">
    <div class="contenedor-panel">
      <PanelSidebar nombre="Administrador" :lineas="['Gestión General']">
        <RouterLink to="/admin/facultades" class="elemento-menu">⚙️ Facultades</RouterLink>
        <RouterLink to="/admin/usuarios" class="elemento-menu">👤 Usuarios</RouterLink>
      </PanelSidebar>

      <main class="contenido-principal">
        <RouterView />
      </main>
    </div>
  </div>
</template>
