"""OBS: el servidor local entrega lo que suena y el espectro (solo lectura, sin CORS)."""
import json
import urllib.error
import urllib.request

import pytest

import servidor


class Falso:
    def pc_estado(self):
        return {"hay": True, "titulo": "Tema", "artista": "Artista", "sonando": True}

    def pc_espectro(self):
        return {"espectro": [1, 2, 3], "dispositivo": "x", "error": ""}


@pytest.fixture
def puerto(monkeypatch):
    monkeypatch.setattr(servidor, "PUERTO", 0)
    monkeypatch.setattr(servidor, "PROVEEDOR", Falso())
    return servidor.iniciar([])


def leer(puerto, ruta):
    return urllib.request.urlopen(f"http://127.0.0.1:{puerto}{ruta}", timeout=5)


def test_ahora_y_espectro(puerto):
    r = leer(puerto, "/api/ahora")
    assert r.headers["Content-Type"].startswith("application/json") and "Access-Control-Allow-Origin" not in r.headers
    assert json.loads(r.read())["titulo"] == "Tema"
    assert json.loads(leer(puerto, "/api/espectro").read())["espectro"] == [1, 2, 3]


def test_sin_app_no_hay_datos(puerto, monkeypatch):
    monkeypatch.setattr(servidor, "PROVEEDOR", None)
    with pytest.raises(urllib.error.HTTPError) as e:
        leer(puerto, "/api/ahora")
    assert e.value.code == 503
