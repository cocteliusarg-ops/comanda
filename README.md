# Comanda

App Android de Jota que lee los avisos de pago de bancos y billeteras, los anota como "comandas" y te deja aprobarlas (despacharlas) al final del día. Tus movimientos se guardan solo en el teléfono.

- `app/src/main/java/com/jota/comanda/`: código Android (lector de avisos, base de datos, bloqueo, aviso de la noche, actualizaciones).
- `app/src/main/assets/www/`: las pantallas (HTML, CSS y JS). Abrir `index.html` en el navegador muestra una vista previa con datos de ejemplo.
- `tools/ParserTest.java`: pruebas del lector de montos.
- `.github/workflows/build-apk.yml`: GitHub arma el APK firmado, firma las pantallas y publica la versión en Releases.
- `llaves/`: llaves de firma cifradas. La clave vive en el secreto `FIRMA_CLAVE` del repositorio.

## Actualizaciones
La app revisa la última versión publicada. Si solo cambiaron las pantallas, baja `pantallas.zip`, comprueba su firma con la llave pública incluida en la app y la aplica sin instalar nada. Si cambió el código de Android, ofrece instalar el APK nuevo encima del anterior.
