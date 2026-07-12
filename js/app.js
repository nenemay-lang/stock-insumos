/* ==================================================================
   app.js
   Lógica de interfaz: navegación, render de vistas y manejadores.
   ================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  DB.seedSiVacio();
  initUsuario();
  initNav();
  renderAll();
});

/* ------------------------------------------------------------------
   OPERADOR ACTIVO (se recuerda en este navegador)
   ------------------------------------------------------------------ */
function initUsuario(){
  const input = document.getElementById('usuarioActivo');
  input.value = localStorage.getItem('si_usuario_activo') || '';
  input.addEventListener('input', () => {
    localStorage.setItem('si_usuario_activo', input.value);
  });
}
function usuarioActual(){
  return document.getElementById('usuarioActivo').value.trim() || 'Sin identificar';
}

/* ------------------------------------------------------------------
   NAVEGACIÓN
   ------------------------------------------------------------------ */
const TITULOS = {
  dashboard: 'Panel general',
  insumos: 'Insumos',
  movimiento: 'Registrar movimiento',
  historial: 'Historial auditable',
  reportes: 'Reportes por sector',
  config: 'Configuración',
};

function initNav(){
  document.querySelectorAll('.nav__item').forEach(btn => {
    btn.addEventListener('click', () => irAVista(btn.dataset.view));
  });
}

function irAVista(view){
  document.querySelectorAll('.nav__item').forEach(b => b.classList.toggle('is-active', b.dataset.view === view));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('is-active', v.id === `view-${view}`));
  document.getElementById('viewTitle').textContent = TITULOS[view] || '';
  renderAll(); // re-renderizar por si cambiaron datos entre vistas
}

function renderAll(){
  renderTopAlert();
  renderDashboard();
  renderInsumosView();
  renderMovimientoView();
  renderHistorialView();
  renderReportesView();
}

/* ------------------------------------------------------------------
   HELPERS DE FORMATO
   ------------------------------------------------------------------ */
function fmtFecha(iso){
  const d = new Date(iso);
  return d.toLocaleDateString('es-AR', { day:'2-digit', month:'2-digit', year:'numeric' }) +
    ' ' + d.toLocaleTimeString('es-AR', { hour:'2-digit', minute:'2-digit' });
}
function estadoInsumo(insumo){
  if (insumo.stockActual <= 0) return 'danger';
  if (insumo.stockActual <= insumo.stockMinimo) return 'warn';
  return 'ok';
}
function etiquetaEstado(estado){
  return { ok:'Normal', warn:'Bajo mínimo', danger:'Agotado' }[estado];
}
function insumoPorId(id){
  return DB.getInsumos().find(i => i.id === id);
}

/* ------------------------------------------------------------------
   ALERTA SUPERIOR
   ------------------------------------------------------------------ */
function renderTopAlert(){
  const insumos = DB.getInsumos();
  const criticos = insumos.filter(i => estadoInsumo(i) !== 'ok');
  const badge = document.getElementById('topAlertBadge');
  const texto = document.getElementById('topAlertText');
  if (criticos.length === 0){
    badge.hidden = true;
    return;
  }
  badge.hidden = false;
  texto.textContent = criticos.length === 1
    ? `1 insumo necesita reposición`
    : `${criticos.length} insumos necesitan reposición`;
}

/* ==================================================================
   DASHBOARD
   ================================================================== */
function renderDashboard(){
  const insumos = DB.getInsumos();
  const movimientos = DB.getMovimientos();
  const hoy = new Date().toDateString();

  const alertas = insumos.filter(i => estadoInsumo(i) !== 'ok').length;
  const movsHoy = movimientos.filter(m => new Date(m.fecha).toDateString() === hoy).length;
  const sectoresActivos = new Set(movimientos.map(m => m.sector)).size;

  const kpis = document.getElementById('kpis');
  kpis.innerHTML = `
    <div class="kpi"><div class="kpi__label">Insumos cargados</div><div class="kpi__value">${insumos.length}</div></div>
    <div class="kpi ${alertas > 0 ? 'kpi--danger' : 'kpi--ok'}"><div class="kpi__label">Alertas de stock</div><div class="kpi__value">${alertas}</div></div>
    <div class="kpi"><div class="kpi__label">Movimientos hoy</div><div class="kpi__value">${movsHoy}</div></div>
    <div class="kpi"><div class="kpi__label">Sectores con movimiento</div><div class="kpi__value">${sectoresActivos}</div></div>
  `;

  const grid = document.getElementById('stockGrid');
  if (insumos.length === 0){
    grid.innerHTML = `<div class="empty">Todavía no cargaste insumos. Andá a la sección «Insumos» para empezar.</div>`;
  } else {
    grid.innerHTML = insumos.map(i => gaugeHTML(i)).join('');
  }

  renderTablaSimple(
    document.querySelector('#lastMoves tbody'),
    [...movimientos].sort((a,b) => new Date(b.fecha) - new Date(a.fecha)).slice(0, 8),
    m => `
      <tr>
        <td class="mono">${fmtFecha(m.fecha)}</td>
        <td><span class="tag tag--${m.tipo}">${m.tipo === 'entrada' ? 'Entrada' : 'Salida'}</span></td>
        <td>${insumoPorId(m.insumoId)?.nombre || '—'}</td>
        <td class="mono">${m.cantidad}</td>
        <td>${m.sector}</td>
        <td>${m.usuario}</td>
      </tr>`,
    6
  );
}

function gaugeHTML(insumo){
  const estado = estadoInsumo(insumo);
  const max = Math.max(insumo.stockActual, insumo.stockMinimo * 1.6, 1);
  const pctFill = Math.min(100, (insumo.stockActual / max) * 100);
  const pctMark = Math.min(100, (insumo.stockMinimo / max) * 100);
  return `
    <div class="gauge">
      <div class="gauge__top">
        <span class="gauge__name">${insumo.nombre}</span>
        <span class="gauge__num">${insumo.stockActual} ${insumo.unidad}</span>
      </div>
      <div class="gauge__track">
        <div class="gauge__fill ${estado !== 'ok' ? 'is-' + estado : ''}" style="width:${pctFill}%"></div>
        <div class="gauge__mark" style="left:${pctMark}%" title="Mínimo: ${insumo.stockMinimo}"></div>
      </div>
      <div class="gauge__foot">
        <span>Mínimo: ${insumo.stockMinimo}</span>
        <span class="gauge__status is-${estado}">${etiquetaEstado(estado)}</span>
      </div>
    </div>`;
}

function renderTablaSimple(tbody, items, rowFn, minRows){
  if (!tbody) return;
  tbody.innerHTML = items.length
    ? items.map(rowFn).join('')
    : `<tr><td colspan="10" class="empty">Sin registros todavía.</td></tr>`;
}

/* ==================================================================
   INSUMOS
   ================================================================== */
function renderInsumosView(){
  const datalist = document.getElementById('categoriasList');
  datalist.innerHTML = DB.getCategorias().map(c => `<option value="${c}">`).join('');

  const filtro = (document.getElementById('buscarInsumo').value || '').toLowerCase();
  const insumos = DB.getInsumos().filter(i =>
    i.nombre.toLowerCase().includes(filtro) || i.categoria.toLowerCase().includes(filtro)
  );

  renderTablaSimple(
    document.querySelector('#tablaInsumos tbody'),
    insumos,
    i => {
      const estado = estadoInsumo(i);
      return `
      <tr>
        <td>${i.nombre}</td>
        <td>${i.categoria}</td>
        <td>${i.unidad}</td>
        <td class="mono">${i.stockActual}</td>
        <td class="mono">${i.stockMinimo}</td>
        <td><span class="tag tag--${estado}">${etiquetaEstado(estado)}</span></td>
        <td><button class="icon-btn" title="Eliminar insumo" data-del-insumo="${i.id}">✕</button></td>
      </tr>`;
    }
  );

  document.querySelectorAll('[data-del-insumo]').forEach(btn => {
    btn.onclick = () => {
      const insumo = insumoPorId(btn.dataset.delInsumo);
      if (confirm(`¿Eliminar "${insumo.nombre}"? El historial de movimientos asociado se conserva.`)){
        DB.deleteInsumo(btn.dataset.delInsumo);
        renderAll();
      }
    };
  });
}

document.getElementById('formInsumo').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  DB.addInsumo({
    nombre: f.nombre.value,
    categoria: f.categoria.value,
    unidad: f.unidad.value,
    stockInicial: f.stockInicial.value,
    stockMinimo: f.stockMinimo.value,
  });
  f.reset();
  renderAll();
});

document.getElementById('buscarInsumo').addEventListener('input', renderInsumosView);

/* ==================================================================
   REGISTRAR MOVIMIENTO
   ================================================================== */
let tipoMovimientoActual = 'entrada';

document.querySelectorAll('#tipoMovimiento .segmented__btn').forEach(btn => {
  btn.addEventListener('click', () => {
    tipoMovimientoActual = btn.dataset.tipo;
    document.querySelectorAll('#tipoMovimiento .segmented__btn').forEach(b => b.classList.toggle('is-active', b === btn));
    document.getElementById('labelSector').firstChild.textContent =
      tipoMovimientoActual === 'entrada' ? 'Sector / origen (opcional)' : 'Sector que retira';
    document.getElementById('inputSector').required = tipoMovimientoActual === 'salida';
  });
});

function renderMovimientoView(){
  const select = document.getElementById('selectInsumoMov');
  const seleccionPrevia = select.value;
  const insumos = DB.getInsumos();
  select.innerHTML = insumos.length
    ? insumos.map(i => `<option value="${i.id}">${i.nombre} — disponible: ${i.stockActual} ${i.unidad}</option>`).join('')
    : `<option value="">Cargá un insumo primero</option>`;
  if (seleccionPrevia) select.value = seleccionPrevia;

  document.getElementById('sectoresList').innerHTML =
    DB.getSectores().map(s => `<option value="${s}">`).join('');
}

document.getElementById('formMovimiento').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  const msg = document.getElementById('movMsg');
  try{
    DB.registrarMovimiento({
      insumoId: f.insumoId.value,
      tipo: tipoMovimientoActual,
      cantidad: f.cantidad.value,
      sector: f.sector.value,
      usuario: usuarioActual(),
      nota: f.nota.value,
    });
    msg.textContent = 'Movimiento registrado. El stock se actualizó al instante.';
    msg.className = 'form__msg ok';
    f.reset();
    renderAll();
  }catch(err){
    msg.textContent = err.message;
    msg.className = 'form__msg error';
  }
});

/* ==================================================================
   HISTORIAL
   ================================================================== */
function poblarFiltrosHistorial(){
  const selInsumo = document.getElementById('filtroInsumo');
  const valInsumo = selInsumo.value;
  selInsumo.innerHTML = `<option value="">Todos</option>` +
    DB.getInsumos().map(i => `<option value="${i.id}">${i.nombre}</option>`).join('');
  selInsumo.value = valInsumo;

  const selSector = document.getElementById('filtroSector');
  const valSector = selSector.value;
  selSector.innerHTML = `<option value="">Todos</option>` +
    DB.getSectores().map(s => `<option value="${s}">${s}</option>`).join('');
  selSector.value = valSector;
}

function renderHistorialView(){
  poblarFiltrosHistorial();

  const insumoF = document.getElementById('filtroInsumo').value;
  const sectorF = document.getElementById('filtroSector').value;
  const tipoF = document.getElementById('filtroTipo').value;
  const desdeF = document.getElementById('filtroDesde').value;
  const hastaF = document.getElementById('filtroHasta').value;

  let movimientos = [...DB.getMovimientos()].sort((a,b) => new Date(b.fecha) - new Date(a.fecha));

  if (insumoF) movimientos = movimientos.filter(m => m.insumoId === insumoF);
  if (sectorF) movimientos = movimientos.filter(m => m.sector === sectorF);
  if (tipoF) movimientos = movimientos.filter(m => m.tipo === tipoF);
  if (desdeF) movimientos = movimientos.filter(m => new Date(m.fecha) >= new Date(desdeF + 'T00:00:00'));
  if (hastaF) movimientos = movimientos.filter(m => new Date(m.fecha) <= new Date(hastaF + 'T23:59:59'));

  renderTablaSimple(
    document.querySelector('#tablaHistorial tbody'),
    movimientos,
    m => `
      <tr>
        <td class="mono">${fmtFecha(m.fecha)}</td>
        <td><span class="tag tag--${m.tipo}">${m.tipo === 'entrada' ? 'Entrada' : 'Salida'}</span></td>
        <td>${insumoPorId(m.insumoId)?.nombre || '(insumo eliminado)'}</td>
        <td class="mono">${m.cantidad}</td>
        <td>${m.sector}</td>
        <td>${m.usuario}</td>
        <td>${m.nota || '—'}</td>
      </tr>`
  );
}

['filtroInsumo','filtroSector','filtroTipo','filtroDesde','filtroHasta'].forEach(id => {
  document.getElementById(id).addEventListener('input', renderHistorialView);
});
document.getElementById('limpiarFiltros').addEventListener('click', () => {
  ['filtroInsumo','filtroSector','filtroTipo','filtroDesde','filtroHasta'].forEach(id => {
    document.getElementById(id).value = '';
  });
  renderHistorialView();
});

/* ==================================================================
   REPORTES POR SECTOR
   ================================================================== */
let chartSectoresInstancia = null;

function renderReportesView(){
  const desde = document.getElementById('repDesde').value;
  const hasta = document.getElementById('repHasta').value;

  let salidas = DB.getMovimientos().filter(m => m.tipo === 'salida');
  if (desde) salidas = salidas.filter(m => new Date(m.fecha) >= new Date(desde + 'T00:00:00'));
  if (hasta) salidas = salidas.filter(m => new Date(m.fecha) <= new Date(hasta + 'T23:59:59'));

  // Agrupar por sector
  const porSector = {}; // sector -> { total, insumos: { insumoId: cantidad } }
  salidas.forEach(m => {
    if (!porSector[m.sector]) porSector[m.sector] = { total: 0, insumos: {} };
    porSector[m.sector].total += m.cantidad;
    porSector[m.sector].insumos[m.insumoId] = (porSector[m.sector].insumos[m.insumoId] || 0) + m.cantidad;
  });

  const sectores = Object.keys(porSector).sort((a,b) => porSector[b].total - porSector[a].total);

  // Tabla
  renderTablaSimple(
    document.querySelector('#tablaReporte tbody'),
    sectores,
    sector => {
      const datos = porSector[sector];
      const insumoTop = Object.entries(datos.insumos).sort((a,b) => b[1]-a[1])[0];
      const nombreTop = insumoTop ? (insumoPorId(insumoTop[0])?.nombre || '—') + ` (${insumoTop[1]})` : '—';
      return `<tr><td>${sector}</td><td class="mono">${datos.total}</td><td>${nombreTop}</td></tr>`;
    }
  );

  // Gráfico
  const ctx = document.getElementById('chartSectores');
  const data = {
    labels: sectores,
    datasets: [{
      label: 'Unidades retiradas',
      data: sectores.map(s => porSector[s].total),
      backgroundColor: '#22406B',
      borderRadius: 4,
      maxBarThickness: 46,
    }],
  };

  if (chartSectoresInstancia) chartSectoresInstancia.destroy();
  if (sectores.length === 0){
    ctx.getContext('2d').clearRect(0, 0, ctx.width, ctx.height);
    return;
  }
  chartSectoresInstancia = new Chart(ctx, {
    type: 'bar',
    data,
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, ticks: { precision: 0 } },
        x: { grid: { display: false } },
      },
    },
  });
}

['repDesde','repHasta'].forEach(id => {
  document.getElementById(id).addEventListener('input', renderReportesView);
});

/* ==================================================================
   CONFIGURACIÓN: BACKUP / RESET
   ================================================================== */
document.getElementById('btnExportar').addEventListener('click', () => {
  const data = DB.exportarTodo();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `stock-insumos-backup-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById('inputImportar').addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try{
      const data = JSON.parse(reader.result);
      DB.importarTodo(data);
      alert('Datos importados correctamente.');
      renderAll();
    }catch(err){
      alert('No se pudo importar el archivo: ' + err.message);
    }
  };
  reader.readAsText(file);
  e.target.value = '';
});

document.getElementById('btnReset').addEventListener('click', () => {
  if (confirm('Esto borra todos los insumos y movimientos guardados en este navegador. ¿Continuar?')){
    DB.borrarTodo();
    renderAll();
  }
});
