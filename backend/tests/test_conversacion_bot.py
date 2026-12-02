"""La conversacion de la bienvenida dice lo que el bot dice.

La pagina dibuja el chat con un JSON que arma `app.conversacion_bot` llamando a
las funciones del bot. Si alguien cambia un texto del bot y no regenera el
JSON, la portada mentiria sobre lo que recibe quien reporta: la segunda prueba
falla en ese caso.
"""

import json
from pathlib import Path

import pytest

from app import conversacion_bot, ingest

# En CI el repositorio esta entero; dentro del contenedor solo esta el backend.
JSON = Path(__file__).resolve().parents[2] / "frontend/componentes/bienvenida/conversacion-bot.json"


def test_se_arma_sin_base_y_con_los_textos_del_bot():
    c = conversacion_bot.armar()

    textos = [m.get("texto", "") for m in c["reportar"] + c["avisos"]]
    assert ingest.PEDIR_UBICACION in textos
    assert ingest.LISTO in textos

    cierre = c["avisos"][-1]
    assert cierre["foto"] == "arreglo"
    assert "quedó resuelto" in cierre["texto"]
    # La atribucion va al final y el enlace no lleva punto pegado.
    assert cierre["texto"].endswith("Dirección: © colaboradores de OpenStreetMap")
    assert "89.236000." not in cierre["texto"]


@pytest.mark.skipif(not JSON.exists(), reason="sin el frontend al lado (contenedor)")
def test_el_json_de_la_pagina_esta_al_dia():
    guardado = json.loads(JSON.read_text(encoding="utf-8"))
    assert guardado == conversacion_bot.armar(), (
        "Cambió un texto del bot: regenerar con "
        "`docker compose exec -T api python -m app.conversacion_bot "
        "> frontend/componentes/bienvenida/conversacion-bot.json`"
    )
