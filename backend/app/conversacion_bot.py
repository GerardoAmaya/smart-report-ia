"""La conversacion del bot que enseña la bienvenida, armada con sus textos reales.

Una captura de Telegram envejece con el primer cambio de un texto —las que
habia en el README salieron sin tildes y con el bot anterior—, y exige un
telefono y un reporte de verdad cada vez. Esto arma la conversacion llamando a
las **mismas funciones** que usa el bot, asi que si cambia un texto, se vuelve a
correr y la pagina dice lo que el bot dice:

    docker compose exec -T api python -m app.conversacion_bot \\
      > frontend/componentes/bienvenida/conversacion-bot.json

Lo unico de ejemplo es lo que no es texto del bot: la hora, la direccion y el
punto. El motivo de la propuesta es el que escribio el modelo para el primer
reporte real en produccion, el de la foto que se muestra.

No toca la base: los objetos se arman en memoria y nunca se guardan.
"""

from __future__ import annotations

import json
import sys
import uuid
from datetime import UTC, datetime

from app import confirm, dispatch, ingest
from app.models import Case, Classification, Crew, Report
from app.taxonomy import Category, Severity

# El 20 de noviembre de 2026, 10:42 a. m. en El Salvador.
CREADO = datetime(2026, 11, 20, 16, 42, tzinfo=UTC)
DIRECCION = "Colonia Manuel José Arce, San Salvador"
PUNTO = (13.699000, -89.236000)
MOTIVO = (
    "Bache profundo en el pavimento que obstruye el paso de vehículos y "
    "personas, creando riesgo de accidentes y daños."
)


class _SoloElPunto:
    """Lo unico que `dispatch.sitio` le pide a la base: las coordenadas."""

    def execute(self, *_):
        return self

    def first(self):
        return PUNTO


def armar() -> dict:
    clasificacion = Classification(
        id=uuid.uuid4(),
        proposed_category=Category.VIALIDAD,
        proposed_severity=Severity.ALTA,
        proposed_reason=MOTIVO,
        final_category=Category.VIALIDAD,
        final_severity=Severity.ALTA,
    )
    reporte = Report(created_at=CREADO, address_text=DIRECCION, location="punto")
    caso = Case(category=Category.VIALIDAD, closing_note="Ya se pavimentó.")
    cuadrilla = Crew(name="Cuadrilla de bacheo")
    sesion = _SoloElPunto()

    pregunta, opciones = confirm.pregunta(clasificacion)
    confirmado = confirm._resumen(clasificacion, "Confirmado, gracias.", Category.VIALIDAD)

    def aviso(tipo: str) -> str:
        return dispatch.mensaje(caso, tipo, cuadrilla, reporte, sesion)

    return {
        "reportar": [
            {"de": "persona", "foto": "bache", "hora": "10:42"},
            {"de": "bot", "texto": ingest.PEDIR_UBICACION, "hora": "10:42"},
            {"de": "persona", "ubicacion": True, "hora": "10:42"},
            {"de": "bot", "texto": ingest.LISTO, "hora": "10:42"},
            {
                "de": "bot",
                "texto": pregunta,
                "botones": [etiqueta for etiqueta, _ in opciones],
                "hora": "10:42",
            },
            {"de": "bot", "texto": confirmado, "hora": "10:43", "reemplaza": True},
        ],
        "avisos": [
            {"de": "bot", "texto": aviso("assigned"), "hora": "11:05"},
            {"de": "bot", "texto": aviso("in_progress"), "hora": "13:20"},
            {"de": "bot", "texto": aviso("closed"), "foto": "arreglo", "hora": "15:48"},
        ],
    }


if __name__ == "__main__":
    json.dump(armar(), sys.stdout, ensure_ascii=False, indent=2)
    sys.stdout.write("\n")
