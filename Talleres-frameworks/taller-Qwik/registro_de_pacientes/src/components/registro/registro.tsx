import { component$, useStyles$ } from "@builder.io/qwik";
import styles from "./registro.css?inline";
import { usePacientes } from "./logica";

export const Registro = component$(() => {
  useStyles$(styles);
  const { estado, registrar, editar, eliminar, limpiar } = usePacientes();
  const tiposSangre = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

  return (
    <div class="contenedor">
      <h1>Registro de Pacientes</h1>

      <div class="formulario">
        <div class="campo">
          <label>Nombre completo:</label>
          <input
            type="text"
            placeholder="Ej. Juan Pérez"
            value={estado.nombre}
            onInput$={(_, el) => (estado.nombre = el.value)}
          />
        </div>

        <div class="campo">
          <label>Cédula (10 dígitos):</label>
          <input
            type="text"
            maxLength={10}
            placeholder="Ej. 0912345678"
            value={estado.cedula}
            onInput$={(_, el) => {
              el.value = el.value.replace(/\D/g, "").slice(0, 10);
              estado.cedula = el.value;
            }}
          />
        </div>

        <div class="campo">
          <label>Teléfono (10 dígitos):</label>
          <input
            type="text"
            maxLength={10}
            placeholder="Ej. 0998765432"
            value={estado.telefono}
            onInput$={(_, el) => {
              el.value = el.value.replace(/\D/g, "").slice(0, 10);
              estado.telefono = el.value;
            }}
          />
        </div>

        <div class="campo">
          <label>Tipo de Sangre:</label>
          <select
            value={estado.sangre}
            onChange$={(_, el) => (estado.sangre = el.value)}
          >
            <option value="">Seleccione un tipo...</option>
            {tiposSangre.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {estado.error && <p class="error">{estado.error}</p>}

        <div class="botones">
          <button class="btn-principal" onClick$={registrar}>
            {estado.editando >= 0 ? "Actualizar" : "Registrar"}
          </button>

          {estado.editando >= 0 && (
            <button class="btn-cancelar" onClick$={limpiar}>
              Cancelar
            </button>
          )}
        </div>
      </div>

      <h2>Pacientes Registrados</h2>
      {estado.pacientes.length === 0 ? (
        <p class="vacio">No hay pacientes registrados todavía.</p>
      ) : (
        <table class="tabla">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Cédula</th>
              <th>Teléfono</th>
              <th>Sangre</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {estado.pacientes.map((p, i) => (
              <tr key={i}>
                <td>{p.nombre}</td>
                <td>{p.cedula}</td>
                <td>{p.telefono}</td>
                <td>{p.sangre}</td>
                <td class="acciones">
                  <button class="btn-editar" onClick$={() => editar(i)}>
                    Editar
                  </button>
                  <button class="btn-eliminar" onClick$={() => eliminar(i)}>
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
});