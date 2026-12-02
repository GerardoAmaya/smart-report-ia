/**
 * Si este navegador ya entro alguna vez al tablero.
 *
 * Sin sesion, `/` manda a la bienvenida a quien llega por primera vez y a la
 * entrada a quien ya trabaja aqui: a un operador cuya sesion vencio no hay que
 * volver a explicarle que es el sistema cada mañana. Es una comodidad por
 * navegador y nada mas: si el almacenamiento no esta, se cae en la bienvenida,
 * que tiene un boton de entrar arriba.
 */
const CLAVE = "smart-report:ya-entro";

export function marcarQueEntro(): void {
  try {
    localStorage.setItem(CLAVE, "1");
  } catch {
    // Navegacion privada o almacenamiento bloqueado: se pierde el atajo.
  }
}

export function yaEntro(): boolean {
  try {
    return localStorage.getItem(CLAVE) === "1";
  } catch {
    return false;
  }
}
