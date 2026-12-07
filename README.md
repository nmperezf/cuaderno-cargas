# Plan Minas 2027

App web para el celular con el plan de 14 semanas hacia la Scott Marathon (Minas, 12–14 de marzo de 2027).

- **Hoy:** sesión del día, registro (hecho, minutos, FC, notas) y comida del día con macros según el peso.
- **Calendario:** las 14 semanas, coloreadas por tipo de día, con horas planificadas y reales.
- **Gimnasio:** rutinas A, B, C y D por fase, registro de cargas, sugerencia de peso (doble progresión) y temporizador de pausa.
- **Bici:** zonas de FC, horas por semana (plan vs real), salidas clave y comida en la bici.
- **Comida:** registro de peso, objetivos por tipo de día, porciones, comidas fijas y menú semanal.

Los datos se guardan en el navegador del teléfono (localStorage). Se puede instalar con "Agregar a pantalla de inicio".

## Sincronización (Railway)

`server.js` sirve la app y guarda los datos en `data/state.json`. Sin dependencias: `npm start`.

- En Railway: desplegar este repositorio y montar un **volumen en `/app/data`** para que los datos no se pierdan en cada despliegue.
- La primera vez, la app pide crear una clave (botón ☁ arriba). En cada dispositivo nuevo se ingresa la misma clave.
- En GitHub Pages no hay servidor: la app guarda solo en el navegador.
