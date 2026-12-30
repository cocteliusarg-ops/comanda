# Comanda

App Android de Jota que lee los avisos de pago del banco y las billeteras, los anota como "comandas" y te deja aprobarlas (despacharlas) al final del día. Todo se guarda en el teléfono.

- `app/src/main/java/com/jota/comanda/`: código Android (lector de avisos, base de datos, aviso de la noche).
- `app/src/main/assets/www/`: las pantallas (HTML, CSS y JS). Abrir `index.html` en el navegador muestra una vista previa con datos de ejemplo.
- `tools/ParserTest.java`: pruebas del lector de montos.
- `.github/workflows/build-apk.yml`: GitHub arma el APK y lo publica en Releases.
- `app/comanda.keystore`: firma fija para que cada versión se instale encima de la anterior. Mantén el repositorio privado.
