# 📦 Stock de Insumos — Control por sector

Aplicación web simple para llevar el control diario de insumos de oficina (resmas, tóners, artículos de librería, etc.), pensada para reemplazar la planilla de Excel que se actualiza "a mano" y siempre llega tarde.

Este proyecto fue diseñado y construido con la asistencia de **IA generativa (Claude, de Anthropic)** como caso de aplicación práctico: tomar una tarea rutinaria y engorrosa de una organización real y convertirla en algo simple y rápido de usar.

---

## 🧩 ¿Qué problema resuelve?

En muchos sectores administrativos, el control de insumos se lleva en una planilla Excel que se actualiza de forma manual y no siempre en el momento en que ocurre el movimiento. Esto genera:

- Compras de urgencia porque nadie vio que un insumo se estaba por agotar.
- Faltantes que se detectan tarde, cuando ya generaron un problema.
- Carga de datos engorrosa, sin un registro claro de quién retiró qué y cuándo.
- Falta de visibilidad sobre cuánto consume cada sector o área.

Esta aplicación ataca esos cuatro puntos directamente.

---

## ✅ ¿Qué hace la aplicación?

| Función | Descripción |
|---|---|
| **Registro de stock** | Cargás cada insumo con su nombre, categoría, unidad de medida y un **stock mínimo** que dispara la alerta. |
| **Actualización automática** | Cada vez que se registra una entrada o una salida, el stock se recalcula al instante. No hay que hacer cuentas ni tocar fórmulas. |
| **Alertas de reposición** | El panel principal muestra qué insumos están por debajo del mínimo (o agotados) con un semáforo visual, sin necesidad de revisar planilla por planilla. |
| **Historial auditable** | Cada movimiento queda registrado con fecha y hora, tipo (entrada/salida), cantidad, sector y el nombre del operador que lo cargó. Se puede filtrar por insumo, sector, tipo de movimiento y rango de fechas. |
| **Control por sector** | Un reporte agrupa las salidas por sector, muestra cuánto consumió cada uno y cuál fue su insumo más solicitado, con un gráfico de barras. |
| **Copia de seguridad** | Los datos se guardan en el navegador. Desde "Configuración" se pueden exportar a un archivo `.json` (para respaldo o para pasarlos a otra computadora) e importar de vuelta. |

---

## 🖥️ ¿Cómo se usa?

### 1. Abrir la aplicación
No requiere instalar nada ni tener conexión a un servidor propio. Alcanza con abrir el archivo `index.html` en el navegador (doble clic, o "Abrir con" → tu navegador favorito), o publicarla con **GitHub Pages** para que todo el equipo entre desde un link.

> La primera vez que se abre, la aplicación carga automáticamente algunos insumos y movimientos de ejemplo para que se pueda ver cómo funciona. Se pueden borrar en cualquier momento desde Configuración.

### 2. Identificarse como operador
Arriba a la izquierda hay un campo **"Operador actual"**. Ahí cada persona escribe su nombre antes de registrar un movimiento — así el historial queda identificado. El navegador lo recuerda para la próxima vez.

### 3. Cargar los insumos
En la sección **Insumos**: nombre, categoría, unidad (resma, caja, unidad, etc.), stock inicial y stock mínimo de alerta. Una vez cargado aparece en el panel y en el selector de movimientos.

### 4. Registrar movimientos
En **Registrar movimiento**: elegís si es una **entrada** (llegó mercadería) o una **salida** (un sector retiró algo), seleccionás el insumo, la cantidad, el sector (en las salidas) y una nota opcional. Al confirmar, el stock se actualiza al instante y queda asentado en el historial.

### 5. Revisar el panel y las alertas
El **Panel general** muestra de un vistazo: cuántos insumos hay cargados, cuántas alertas de stock bajo hay activas, los movimientos del día y una barra de nivel por cada insumo (con una marca en el punto donde se dispara la alerta).

### 6. Consultar el historial
En **Historial** se puede filtrar por insumo, sector, tipo de movimiento y rango de fechas — útil para auditorías o para explicarle a alguien por qué se acabó tal insumo.

### 7. Ver el consumo por sector
En **Reportes por sector** se puede filtrar por rango de fechas y ver cuánto retiró cada sector, con un gráfico de barras y el insumo que más consumió cada uno.

### 8. Resguardar los datos
Como todo se guarda en el navegador (no hay una base de datos externa), conviene exportar una copia de seguridad de vez en cuando desde **Configuración → Exportar datos**. Ese mismo archivo sirve para restaurar la información en otra computadora con **Importar datos**.

---

## 🛠️ Cómo está construido

- **HTML, CSS y JavaScript puro** (sin frameworks ni instalación de dependencias) para que cualquiera pueda clonar el repositorio y abrirlo directamente.
- Los datos se guardan con `localStorage` del navegador — no requiere backend ni base de datos.
- El gráfico de consumo por sector usa [Chart.js](https://www.chartjs.org/) cargado desde CDN.

```
stock-insumos/
├── index.html          → estructura de la aplicación (panel, formularios, tablas)
├── css/
│   └── style.css       → estilos visuales
├── js/
│   ├── storage.js       → capa de datos (alta, baja y consulta de insumos y movimientos)
│   └── app.js           → lógica de la interfaz (navegación, render, validaciones)
└── README.md
```

### Publicarlo para que lo use todo el sector (opcional)
1. Subir este repositorio a GitHub.
2. Ir a **Settings → Pages**, elegir la rama principal y la carpeta raíz.
3. GitHub genera un link público (`https://usuario.github.io/nombre-repo/`) que cualquiera en la organización puede abrir desde el navegador.

> Importante: como los datos se guardan en el navegador de cada persona, si varias personas usan la app desde equipos distintos, conviene definir quién centraliza la carga (o exportar/importar el respaldo `.json` para mantener todos los equipos sincronizados).

---

## ⚠️ Limitaciones conocidas

- Al guardarse en `localStorage`, los datos **no se comparten automáticamente entre distintos navegadores o computadoras**. Para un uso multiusuario en tiempo real con una única fuente de verdad, el siguiente paso natural sería migrar el almacenamiento a un backend con una base de datos compartida.
- No tiene autenticación: el campo "Operador actual" es un dato declarado, no una validación de identidad. Es un punto de partida pensado para un equipo chico donde la confianza interna alcanza; si se necesitara más control, se podría sumar un login simple.

---

## 💡 Motivación del proyecto

Este trabajo nace de un problema concreto y cotidiano: el control de insumos de oficina en un sector de una organización, que hoy se lleva en una planilla Excel desactualizada. El objetivo fue usar IA generativa para diseñar y construir, de punta a punta, una herramienta que resuelva ese problema puntual — convirtiendo una tarea rutinaria y propensa a errores en un proceso simple, rápido y con trazabilidad.
