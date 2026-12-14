# ScanNGoFINAL

A QR code scanner that runs in the browser: https://canpake59.github.io/ScanNGoFINAL/

Tap the QR code, then use the camera or choose a picture. The value of the code is shown on the page. Pictures and camera video stay on your device.

To run it locally, serve this folder with any static server (for example `python -m http.server`) and open it at `localhost`. Browsers only allow the camera on `localhost` or HTTPS.

QR codes are read with [jsQR](https://github.com/cozmo/jsQR) (Apache 2.0), included in `src/vendor`.
