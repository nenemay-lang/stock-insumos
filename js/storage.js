/* ==================================================================
   storage.js
   Capa de datos. Todo se guarda en localStorage del navegador.
   Estructura:
     insumos:    [{ id, nombre, categoria, unidad, stockActual, stockMinimo, creado }]
     movimientos:[{ id, insumoId, tipo:'entrada'|'salida', cantidad, sector, usuario, nota, fecha }]
     sectores:   ['Recepción', 'Administración', ...]  (para autocompletar)
   ================================================================== */

const DB_KEYS = {
  insumos: 'si_insumos',
  movimientos: 'si_movimientos',
  sectores: 'si_sectores',
};

const DB = {

  _read(key){
    try{
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    }catch(e){
      console.error('Error leyendo', key, e);
      return [];
    }
  },
  _write(key, value){
    localStorage.setItem(key, JSON.stringify(value));
  },

  // ---------- INSUMOS ----------
  getInsumos(){ return this._read(DB_KEYS.insumos); },
  saveInsumos(list){ this._write(DB_KEYS.insumos, list); },

  addInsumo({ nombre, categoria, unidad, stockInicial, stockMinimo }){
    const insumos = this.getInsumos();
    const insumo = {
      id: 'ins_' + Date.now() + '_' + Math.floor(Math.random()*1000),
      nombre: nombre.trim(),
      categoria: (categoria || 'General').trim(),
      unidad: unidad.trim(),
      stockActual: Number(stockInicial) || 0,
      stockMinimo: Number(stockMinimo) || 0,
      creado: new Date().toISOString(),
    };
    insumos.push(insumo);
    this.saveInsumos(insumos);
    if (insumo.categoria) this.addCategoriaSiNoExiste(insumo.categoria);
    return insumo;
  },

  deleteInsumo(id){
    const insumos = this.getInsumos().filter(i => i.id !== id);
    this.saveInsumos(insumos);
  },

  _categorias: new Set(),
  addCategoriaSiNoExiste(cat){
    // se guarda implícitamente a través de los insumos existentes
  },
  getCategorias(){
    const set = new Set(this.getInsumos().map(i => i.categoria).filter(Boolean));
    return Array.from(set).sort();
  },

  // ---------- SECTORES ----------
  getSectores(){ return this._read(DB_KEYS.sectores); },
  saveSectores(list){ this._write(DB_KEYS.sectores, list); },
  addSectorSiNoExiste(nombre){
    if (!nombre) return;
    const sectores = this.getSectores();
    const normalizado = nombre.trim();
    if (normalizado && !sectores.some(s => s.toLowerCase() === normalizado.toLowerCase())){
      sectores.push(normalizado);
      this.saveSectores(sectores);
    }
  },

  // ---------- MOVIMIENTOS ----------
  getMovimientos(){ return this._read(DB_KEYS.movimientos); },
  saveMovimientos(list){ this._write(DB_KEYS.movimientos, list); },

  registrarMovimiento({ insumoId, tipo, cantidad, sector, usuario, nota }){
    const insumos = this.getInsumos();
    const insumo = insumos.find(i => i.id === insumoId);
    if (!insumo) throw new Error('El insumo seleccionado no existe.');

    const cant = Number(cantidad);
    if (!cant || cant <= 0) throw new Error('La cantidad debe ser mayor a cero.');

    if (tipo === 'salida' && cant > insumo.stockActual){
      throw new Error(`Stock insuficiente. Disponible: ${insumo.stockActual} ${insumo.unidad}.`);
    }

    insumo.stockActual = tipo === 'entrada'
      ? insumo.stockActual + cant
      : insumo.stockActual - cant;
    this.saveInsumos(insumos);

    const movimientos = this.getMovimientos();
    const movimiento = {
      id: 'mov_' + Date.now() + '_' + Math.floor(Math.random()*1000),
      insumoId,
      tipo,
      cantidad: cant,
      sector: (sector || '').trim() || (tipo === 'entrada' ? 'Depósito / Compras' : 'Sin especificar'),
      usuario: (usuario || 'Sin identificar').trim(),
      nota: (nota || '').trim(),
      fecha: new Date().toISOString(),
    };
    movimientos.push(movimiento);
    this.saveMovimientos(movimientos);

    if (movimiento.sector) this.addSectorSiNoExiste(movimiento.sector);

    return { movimiento, insumo };
  },

  // ---------- BACKUP ----------
  exportarTodo(){
    return {
      version: 1,
      exportadoEl: new Date().toISOString(),
      insumos: this.getInsumos(),
      movimientos: this.getMovimientos(),
      sectores: this.getSectores(),
    };
  },
  importarTodo(data){
    if (!data || !Array.isArray(data.insumos) || !Array.isArray(data.movimientos)){
      throw new Error('El archivo no tiene el formato esperado.');
    }
    this.saveInsumos(data.insumos);
    this.saveMovimientos(data.movimientos);
    this.saveSectores(data.sectores || []);
  },
  borrarTodo(){
    this.saveInsumos([]);
    this.saveMovimientos([]);
    this.saveSectores([]);
  },

  // ---------- SEED (datos de ejemplo, solo si está todo vacío) ----------
  seedSiVacio(){
    if (this.getInsumos().length > 0) return;

    const ahora = Date.now();
    const insumosSeed = [
      { id:'ins_seed_1', nombre:'Resma A4', categoria:'Papelería', unidad:'resma', stockActual:8, stockMinimo:10, creado:new Date(ahora).toISOString() },
      { id:'ins_seed_2', nombre:'Tóner HP 85A', categoria:'Impresión', unidad:'unidad', stockActual:3, stockMinimo:2, creado:new Date(ahora).toISOString() },
      { id:'ins_seed_3', nombre:'Birome azul', categoria:'Librería', unidad:'unidad', stockActual:40, stockMinimo:15, creado:new Date(ahora).toISOString() },
      { id:'ins_seed_4', nombre:'Carpetas A4', categoria:'Librería', unidad:'unidad', stockActual:12, stockMinimo:20, creado:new Date(ahora).toISOString() },
    ];
    this.saveInsumos(insumosSeed);
    this.saveSectores(['Recepción', 'Administración', 'Mesa de entradas', 'Depósito / Compras']);

    const diasAtras = n => new Date(ahora - n*86400000).toISOString();
    const movimientosSeed = [
      { id:'mov_seed_1', insumoId:'ins_seed_1', tipo:'entrada', cantidad:20, sector:'Depósito / Compras', usuario:'Compras', nota:'Compra mensual', fecha:diasAtras(20) },
      { id:'mov_seed_2', insumoId:'ins_seed_1', tipo:'salida', cantidad:6, sector:'Recepción', usuario:'M. Gómez', nota:'', fecha:diasAtras(12) },
      { id:'mov_seed_3', insumoId:'ins_seed_1', tipo:'salida', cantidad:6, sector:'Administración', usuario:'J. Pérez', nota:'', fecha:diasAtras(3) },
      { id:'mov_seed_4', insumoId:'ins_seed_2', tipo:'entrada', cantidad:5, sector:'Depósito / Compras', usuario:'Compras', nota:'', fecha:diasAtras(30) },
      { id:'mov_seed_5', insumoId:'ins_seed_2', tipo:'salida', cantidad:2, sector:'Mesa de entradas', usuario:'M. Gómez', nota:'Impresora fuera de línea', fecha:diasAtras(5) },
      { id:'mov_seed_6', insumoId:'ins_seed_3', tipo:'salida', cantidad:10, sector:'Administración', usuario:'J. Pérez', nota:'', fecha:diasAtras(8) },
      { id:'mov_seed_7', insumoId:'ins_seed_4', tipo:'salida', cantidad:8, sector:'Recepción', usuario:'M. Gómez', nota:'', fecha:diasAtras(2) },
    ];
    this.saveMovimientos(movimientosSeed);
  },
};
