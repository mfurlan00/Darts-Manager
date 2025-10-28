/* Darts Manager - Aplicación local para gestión de dardos */

(() => {
  'use strict';

  // ---------------------------
  // Utilidades generales
  // ---------------------------
  const Utils = {
    deepClone(value) {
      if (typeof structuredClone === 'function') {
        return structuredClone(value);
      }
      return JSON.parse(JSON.stringify(value));
    },
    toNumber(value, fallback = 0) {
      const num = Number(value);
      return Number.isFinite(num) ? num : fallback;
    },
    toInt(value, fallback = 0) {
      const num = parseInt(value, 10);
      return Number.isFinite(num) ? num : fallback;
    },
    stringIncludes(target, query) {
      if (!query) return true;
      if (!target) return false;
      return target.toString().toLowerCase().includes(query.toLowerCase());
    },
    formatCurrency(value, currencySymbol) {
      const amount = Number.isFinite(value) ? value : Utils.toNumber(value, 0);
      const formatted = amount.toLocaleString('es-ES', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
      return `${currencySymbol} ${formatted}`;
    },
    formatNumber(value, decimals = 2) {
      const amount = Number.isFinite(value) ? value : Utils.toNumber(value, 0);
      return amount.toLocaleString('es-ES', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      });
    },
    parseDate(value) {
      if (!value) return null;
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? null : date;
    },
    formatDate(value) {
      const date = Utils.parseDate(value);
      if (!date) return '—';
      return date.toLocaleDateString('es-ES');
    },
    sortBy(list, selector, direction = 'asc') {
      const dir = direction === 'desc' ? -1 : 1;
      return [...list].sort((a, b) => {
        const valueA = selector(a);
        const valueB = selector(b);
        if (valueA < valueB) return -1 * dir;
        if (valueA > valueB) return 1 * dir;
        return 0;
      });
    },
    debounce(fn, delay = 300) {
      let timer;
      return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
      };
    },
    parseTags(input) {
      if (!input) return [];
      return input
        .split(',')
        .map(tag => tag.trim())
        .filter(Boolean);
    },
    joinTags(tags) {
      return Array.isArray(tags) ? tags.join(', ') : '';
    },
    monthKey(dateString) {
      const date = Utils.parseDate(dateString);
      if (!date) return 'Sin fecha';
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    },
    evaluatePricingRule(rule, cost) {
      const fallback = Number(cost) || 0;
      if (!rule || typeof rule !== 'string') return fallback;
      const cleaned = rule.replace(/\s+/g, '');
      if (!/^[0-9+\-*/().coste]*$/i.test(cleaned)) {
        return fallback;
      }
      try {
        // eslint-disable-next-line no-new-func
        const fn = new Function('coste', `return (${rule});`);
        const result = fn(Number(cost) || 0);
        return Number.isFinite(result) ? result : fallback;
      } catch (error) {
        console.warn('Regla PVP inválida', error);
        return fallback;
      }
    },
    clamp(value, min, max) {
      return Math.min(Math.max(value, min), max);
    },
    percentage(part, total) {
      if (!total) return 0;
      return (part / total) * 100;
    },
    csvEscape(value) {
      if (value === null || value === undefined) return '';
      const str = String(value);
      if (/[",;\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    },
    objectsToCsv(rows) {
      if (!rows.length) return '';
      const headers = Object.keys(rows[0]);
      const headerLine = headers.map(Utils.csvEscape).join(';');
      const lines = rows.map(row => headers.map(key => Utils.csvEscape(row[key])).join(';'));
      return [headerLine, ...lines].join('\n');
    },
    downloadFile(filename, content, mimeType) {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    },
    ensureHttps(url) {
      if (!url) return '';
      if (/^https?:/i.test(url)) return url;
      return `https://${url}`;
    },
    capitalise(text) {
      if (!text) return '';
      return text.charAt(0).toUpperCase() + text.slice(1);
    }
  };

  // ---------------------------
  // Datos por defecto / demo
  // ---------------------------
  const PLACEHOLDER_IMG = 'data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 64 64%27%3E%3Crect width=%2764%27 height=%2764%27 rx=%278%27 ry=%278%27 fill=%27%23385ad6%27/%3E%3Cpath d=%27M12 32h40%27 stroke=%27%23ffffff%27 stroke-width=%274%27 stroke-linecap=%27round%27/%3E%3Cpath d=%27M32 12v40%27 stroke=%27%23ffffff%27 stroke-width=%274%27 stroke-linecap=%27round%27/%3E%3C/svg%3E';

  const DEFAULT_STATE = {
    parts: [
      {
        id: 'P1',
        tipo: 'barril',
        marca: 'Target',
        modelo: 'Carrera Azzurri',
        tamano_o_peso: '23g',
        stock: 10,
        estado: 'nuevo',
        precio_compra: 28.5,
        precio_venta_sugerido: 45,
        url_compra: 'https://ejemplo.com/target-carrera',
        imagen: PLACEHOLDER_IMG,
        notas: 'Barril de tungsteno 90%.',
        movimientos: []
      },
      {
        id: 'P2',
        tipo: 'barril',
        marca: 'Unicorn',
        modelo: 'Phase 5',
        tamano_o_peso: '21g',
        stock: 8,
        estado: 'nuevo',
        precio_compra: 32,
        precio_venta_sugerido: 48,
        url_compra: 'https://ejemplo.com/unicorn-phase5',
        imagen: PLACEHOLDER_IMG,
        notas: '',
        movimientos: []
      },
      {
        id: 'P3',
        tipo: 'caña',
        marca: 'Harrows',
        modelo: 'Supergrip Medium',
        tamano_o_peso: '47mm',
        stock: 24,
        estado: 'nuevo',
        precio_compra: 2.6,
        precio_venta_sugerido: 4.9,
        url_compra: 'https://ejemplo.com/harrows-supergrip',
        imagen: PLACEHOLDER_IMG,
        notas: 'Set de 3 unidades.',
        movimientos: []
      },
      {
        id: 'P4',
        tipo: 'caña',
        marca: 'Target',
        modelo: 'Pro Grip Short',
        tamano_o_peso: '36mm',
        stock: 18,
        estado: 'nuevo',
        precio_compra: 2.4,
        precio_venta_sugerido: 4.5,
        url_compra: 'https://ejemplo.com/target-progrip',
        imagen: PLACEHOLDER_IMG,
        notas: '',
        movimientos: []
      },
      {
        id: 'P5',
        tipo: 'punta',
        marca: 'Target',
        modelo: 'Pixel Steel',
        tamano_o_peso: '26mm',
        stock: 60,
        estado: 'nuevo',
        precio_compra: 0.5,
        precio_venta_sugerido: 1,
        url_compra: 'https://ejemplo.com/pixel-steel',
        imagen: PLACEHOLDER_IMG,
        notas: '',
        movimientos: []
      },
      {
        id: 'P6',
        tipo: 'punta',
        marca: 'Harrows',
        modelo: 'Conversion Soft',
        tamano_o_peso: '25mm',
        stock: 55,
        estado: 'nuevo',
        precio_compra: 0.55,
        precio_venta_sugerido: 1.1,
        url_compra: 'https://ejemplo.com/harrows-soft',
        imagen: PLACEHOLDER_IMG,
        notas: '',
        movimientos: []
      },
      {
        id: 'P7',
        tipo: 'ala',
        marca: 'Winmau',
        modelo: 'Prism Alpha',
        tamano_o_peso: 'Standard',
        stock: 40,
        estado: 'nuevo',
        precio_compra: 1.2,
        precio_venta_sugerido: 2.8,
        url_compra: 'https://ejemplo.com/winmau-prism',
        imagen: PLACEHOLDER_IMG,
        notas: '',
        movimientos: []
      },
      {
        id: 'P8',
        tipo: 'ala',
        marca: 'L-Style',
        modelo: 'Shape Blue',
        tamano_o_peso: 'Shape',
        stock: 36,
        estado: 'nuevo',
        precio_compra: 1.5,
        precio_venta_sugerido: 3.2,
        url_compra: 'https://ejemplo.com/lstyle-blue',
        imagen: PLACEHOLDER_IMG,
        notas: '',
        movimientos: []
      },
      {
        id: 'P9',
        tipo: 'accesorio',
        marca: 'Harrows',
        modelo: 'Blaze Estuche',
        tamano_o_peso: 'Doble',
        stock: 12,
        estado: 'nuevo',
        precio_compra: 12.9,
        precio_venta_sugerido: 19.9,
        url_compra: 'https://ejemplo.com/harrows-blaze',
        imagen: PLACEHOLDER_IMG,
        notas: 'Estuche rígido.',
        movimientos: []
      }
    ],
    assemblies: [
      {
        id: 'A1',
        nombre: 'Dardo Pro Azul',
        part_barril: 'P1',
        part_cana: 'P3',
        part_punta: 'P5',
        part_ala: 'P7',
        accesorios_ids: ['P9'],
        pvp: 69.9,
        coste: 0,
        margen: 0
      },
      {
        id: 'A2',
        nombre: 'Dardo Carbon Lite',
        part_barril: 'P2',
        part_cana: 'P4',
        part_punta: 'P6',
        part_ala: 'P8',
        accesorios_ids: [],
        pvp: 64.5,
        coste: 0,
        margen: 0
      },
      {
        id: 'A3',
        nombre: 'Dardo Liga Club',
        part_barril: 'P1',
        part_cana: 'P4',
        part_punta: 'P5',
        part_ala: 'P7',
        accesorios_ids: [],
        pvp: 59.9,
        coste: 0,
        margen: 0
      }
    ],
    tasks: [
      {
        id: 'T1',
        titulo: 'Reponer cañas medianas',
        vencimiento: '2025-11-05',
        estado: 'pendiente',
        tags: ['compra', 'stock'],
        prioridad: 'alta'
      },
      {
        id: 'T2',
        titulo: 'Preparar lote Dardo Pro Azul',
        vencimiento: '2025-10-30',
        estado: 'en progreso',
        tags: ['ensamblaje'],
        prioridad: 'media'
      },
      {
        id: 'T3',
        titulo: 'Enviar pedido O1',
        vencimiento: '2025-10-28',
        estado: 'pendiente',
        tags: ['envio'],
        prioridad: 'alta'
      },
      {
        id: 'T4',
        titulo: 'Revisión costes proveedores',
        vencimiento: '2025-11-10',
        estado: 'pendiente',
        tags: ['finanzas'],
        prioridad: 'media'
      },
      {
        id: 'T5',
        titulo: 'Publicar promoción mensual',
        vencimiento: '2025-10-29',
        estado: 'completada',
        tags: ['marketing'],
        prioridad: 'baja'
      }
    ],
    orders: [
      {
        id: 'O1',
        assembly_id: 'A1',
        cantidad: 2,
        cliente: {
          nombre: 'Mario Gómez',
          email: 'mario@example.com',
          telefono: '+34 600 111 222',
          direccion: 'C/ Gran Vía 23, Madrid'
        },
        precio_unitario: 69.9,
        estado_envio: 'pendiente',
        transportista: 'Correos',
        tracking: '',
        fecha: '2025-10-27',
        notas: '',
        pagado: false
      },
      {
        id: 'O2',
        assembly_id: 'A2',
        cantidad: 1,
        cliente: {
          nombre: 'Laura Pérez',
          email: 'laura@example.com',
          telefono: '+34 630 555 987',
          direccion: 'Av. Diagonal 410, Barcelona'
        },
        precio_unitario: 64.5,
        estado_envio: 'enviado',
        transportista: 'SEUR',
        tracking: 'SE123456789ES',
        fecha: '2025-10-22',
        notas: 'Cliente solicita seguimiento diario.',
        pagado: true,
        ingreso_id: 'I2'
      }
    ],
    expenses: [
      {
        id: 'E1',
        fecha: '2025-10-20',
        concepto: 'Compra barriles Carrera',
        categoria: 'stock',
        monto: 285,
        referencia: 'Factura 123'
      },
      {
        id: 'E2',
        fecha: '2025-10-24',
        concepto: 'Envio SEUR pedido O2',
        categoria: 'envio',
        monto: 8.5,
        referencia: 'O2'
      },
      {
        id: 'E3',
        fecha: '2025-10-21',
        concepto: 'Material marketing Octubre',
        categoria: 'marketing',
        monto: 45,
        referencia: 'Campaña Flyers'
      }
    ],
    incomes: [
      {
        id: 'I1',
        fecha: '2025-10-23',
        concepto: 'Venta pedido O1 (anticipo)',
        monto: 69.9,
        referencia: 'O1'
      },
      {
        id: 'I2',
        fecha: '2025-10-24',
        concepto: 'Venta pedido O2',
        monto: 64.5,
        referencia: 'O2'
      }
    ],
    settings: {
      moneda: '€',
      regla_pvp: 'coste * 1.6',
      umbral_bajo_stock: 3,
      tema: 'auto'
    },
    meta: {
      counters: {
        parts: 9,
        assemblies: 3,
        tasks: 5,
        orders: 2,
        expenses: 3,
        incomes: 2
      }
    }
  };

  // ---------------------------
  // Lógica de negocio pura
  // ---------------------------
  const Logic = (() => {
    const round = (value, precision = 2) => {
      const factor = 10 ** precision;
      return Math.round((Number(value) || 0) * factor) / factor;
    };

    function resolvePart(id, state) {
      return state.parts.find(part => part.id === id) || null;
    }

    function resolveAssemblyParts(assembly, state) {
      if (!assembly) return [];
      const ids = [assembly.part_barril, assembly.part_cana, assembly.part_punta, assembly.part_ala];
      const base = ids.map(id => resolvePart(id, state)).filter(Boolean);
      const accessories = (assembly.accesorios_ids || []).map(id => resolvePart(id, state)).filter(Boolean);
      return [...base, ...accessories];
    }

    function computeAssemblyCost(assembly, state) {
      const parts = resolveAssemblyParts(assembly, state);
      return round(parts.reduce((total, part) => total + Utils.toNumber(part.precio_compra, 0), 0));
    }

    function computeSuggestedPvp(assembly, state) {
      const cost = computeAssemblyCost(assembly, state);
      return round(Utils.evaluatePricingRule(state.settings.regla_pvp, cost));
    }

    function computeMargin(pvp, cost) {
      return round(Utils.toNumber(pvp, 0) - Utils.toNumber(cost, 0));
    }

    function marginPercent(margin, cost) {
      if (!cost) return 0;
      return round((margin / cost) * 100);
    }

    function totalIncomes(incomes) {
      return round(incomes.reduce((acc, item) => acc + Utils.toNumber(item.monto, 0), 0));
    }

    function totalExpenses(expenses) {
      return round(expenses.reduce((acc, item) => acc + Utils.toNumber(item.monto, 0), 0));
    }

    function collectMonthlyTotals(entries) {
      const map = new Map();
      entries.forEach(entry => {
        const key = Utils.monthKey(entry.fecha);
        const prev = map.get(key) || 0;
        map.set(key, round(prev + Utils.toNumber(entry.monto, 0)));
      });
      return Array.from(map.entries()).sort(([a], [b]) => (a > b ? 1 : -1));
    }

    function collectPartConsumption(state) {
      const partsMap = new Map();
      state.orders.forEach(order => {
        const assembly = state.assemblies.find(item => item.id === order.assembly_id);
        if (!assembly) return;
        const ids = [
          assembly.part_barril,
          assembly.part_cana,
          assembly.part_punta,
          assembly.part_ala,
          ...(assembly.accesorios_ids || [])
        ];
        ids.forEach(partId => {
          const part = resolvePart(partId, state);
          if (!part) return;
          const current = partsMap.get(partId) || { part, cantidad: 0 };
          current.cantidad += Utils.toInt(order.cantidad, 0);
          partsMap.set(partId, current);
        });
      });
      return Array.from(partsMap.values()).sort((a, b) => b.cantidad - a.cantidad);
    }

    function collectAssemblySales(state) {
      const map = new Map();
      state.orders.forEach(order => {
        const assembly = state.assemblies.find(item => item.id === order.assembly_id);
        if (!assembly) return;
        const current = map.get(order.assembly_id) || { assembly, cantidad: 0, total: 0 };
        const qty = Utils.toInt(order.cantidad, 0);
        current.cantidad += qty;
        current.total += Utils.toNumber(order.precio_unitario, 0) * qty;
        map.set(order.assembly_id, current);
      });
      return Array.from(map.values()).sort((a, b) => b.cantidad - a.cantidad);
    }

    return {
      round,
      resolvePart,
      resolveAssemblyParts,
      computeAssemblyCost,
      computeSuggestedPvp,
      computeMargin,
      marginPercent,
      totalIncomes,
      totalExpenses,
      collectMonthlyTotals,
      collectPartConsumption,
      collectAssemblySales
    };
  })();

  // ---------------------------
  // Store reactivo
  // ---------------------------
  const Store = (() => {
    const STORAGE_KEY = 'darts-manager-state-v1';
    const SAVE_DELAY = 350;
    const ID_PREFIX = {
      parts: 'P',
      assemblies: 'A',
      tasks: 'T',
      orders: 'O',
      expenses: 'E',
      incomes: 'I'
    };

    let state = Utils.deepClone(DEFAULT_STATE);
    let subscribers = [];
    let saveTimer = null;

    function ensureCollections(target) {
      const collections = ['parts', 'assemblies', 'tasks', 'orders', 'expenses', 'incomes'];
      collections.forEach(key => {
        if (!Array.isArray(target[key])) {
          target[key] = [];
        }
      });
      if (!target.settings) {
        target.settings = Utils.deepClone(DEFAULT_STATE.settings);
      } else {
        target.settings = { ...DEFAULT_STATE.settings, ...target.settings };
      }
      if (!target.meta) {
        target.meta = { counters: {} };
      }
      if (!target.meta.counters) {
        target.meta.counters = {};
      }
      target.parts.forEach(part => {
        if (!part || typeof part !== 'object') return;
        part.estado = part.estado === 'usado' ? 'usado' : 'nuevo';
      });
      ensureCounters(target);
    }

    function ensureCounters(target) {
      Object.entries(ID_PREFIX).forEach(([collection, prefix]) => {
        const maxId = target[collection].reduce((acc, item) => {
          if (!item?.id || typeof item.id !== 'string') return acc;
          const match = item.id.match(/\d+$/);
          if (!match) return acc;
          return Math.max(acc, Number(match[0]));
        }, 0);
        const current = Number(target.meta.counters[collection] || 0);
        target.meta.counters[collection] = Math.max(current, maxId);
      });
    }

    function applyDerived() {
      state.assemblies.forEach(assembly => {
        const cost = Logic.computeAssemblyCost(assembly, state);
        assembly.coste = Logic.round(cost);
        if (!assembly.pvp || assembly.pvp <= 0) {
          assembly.pvp = Logic.computeSuggestedPvp(assembly, state);
        }
        assembly.margen = Logic.computeMargin(assembly.pvp, assembly.coste);
        assembly.margen_porcentaje = Logic.marginPercent(assembly.margen, assembly.coste);
      });
    }

    function loadState() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return Utils.deepClone(DEFAULT_STATE);
        const parsed = JSON.parse(raw);
        const next = Utils.deepClone(parsed);
        ensureCollections(next);
        return next;
      } catch (error) {
        console.warn('No se pudo cargar el estado, usando demo.', error);
        return Utils.deepClone(DEFAULT_STATE);
      }
    }

    function persist() {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (error) {
        console.warn('No se pudo guardar en localStorage.', error);
      }
    }

    const scheduleSave = Utils.debounce(persist, SAVE_DELAY);

    function notify() {
      const snapshot = Utils.deepClone(state);
      subscribers.forEach(listener => listener(snapshot));
    }

    function mutate(mutator, { silent = false } = {}) {
      mutator(state);
      ensureCollections(state);
      applyDerived();
      scheduleSave();
      if (!silent) {
        notify();
      }
    }

    function init() {
      state = loadState();
      applyDerived();
      notify();
    }

    function subscribe(listener) {
      subscribers.push(listener);
      listener(Utils.deepClone(state));
      return () => {
        subscribers = subscribers.filter(item => item !== listener);
      };
    }

    function generateId(collectionKey) {
      if (!state.meta.counters[collectionKey]) {
        state.meta.counters[collectionKey] = 0;
      }
      state.meta.counters[collectionKey] += 1;
      return `${ID_PREFIX[collectionKey]}${state.meta.counters[collectionKey]}`;
    }

    function replaceState(newState) {
      state = Utils.deepClone(newState);
      ensureCollections(state);
      applyDerived();
      scheduleSave();
      notify();
    }

    function reset() {
      replaceState(DEFAULT_STATE);
    }

    function exportState() {
      return Utils.deepClone(state);
    }

    function importState(importedState, { replace = false } = {}) {
      const sanitized = Utils.deepClone(importedState);
      ensureCollections(sanitized);
      if (replace) {
        replaceState(sanitized);
        return;
      }
      mutate(current => {
        const collections = ['parts', 'assemblies', 'tasks', 'orders', 'expenses', 'incomes'];
        collections.forEach(collection => {
          const existingMap = new Map(current[collection].map(item => [item.id, item]));
          sanitized[collection].forEach(item => {
            existingMap.set(item.id, item);
          });
          current[collection] = Array.from(existingMap.values());
        });
        current.settings = { ...current.settings, ...sanitized.settings };
      });
    }

    return {
      init,
      subscribe,
      mutate,
      replaceState,
      reset,
      exportState,
      importState,
      generateId,
      getState: () => Utils.deepClone(state)
    };
  })();

  // ---------------------------
  // Acciones principales
  // ---------------------------
  const Actions = (() => {
    function upsertTask(payload) {
      const { id, titulo, vencimiento, prioridad, estado, tags } = payload;
      if (!titulo) throw new Error('El título de la tarea es obligatorio.');
      const normalizedTags = Array.isArray(tags) ? tags : Utils.parseTags(tags);
      const safeEstado = estado || 'pendiente';
      const safePrioridad = prioridad || 'media';
      Store.mutate(state => {
        if (id) {
          const task = state.tasks.find(item => item.id === id);
          if (!task) throw new Error('Tarea no encontrada.');
          task.titulo = titulo;
          task.vencimiento = vencimiento || '';
          task.prioridad = safePrioridad;
          task.estado = safeEstado;
          task.tags = normalizedTags;
        } else {
          state.tasks.push({
            id: Store.generateId('tasks'),
            titulo,
            vencimiento: vencimiento || '',
            prioridad: safePrioridad,
            estado: safeEstado,
            tags: normalizedTags
          });
        }
      });
    }

    function duplicateTask(id) {
      Store.mutate(state => {
        const original = state.tasks.find(task => task.id === id);
        if (!original) throw new Error('Tarea no encontrada para duplicar.');
        const copy = { ...Utils.deepClone(original), id: Store.generateId('tasks') };
        copy.titulo = `${copy.titulo} (copia)`;
        state.tasks.push(copy);
      });
    }

    function deleteTask(id) {
      Store.mutate(state => {
        state.tasks = state.tasks.filter(task => task.id !== id);
      });
    }

    function toggleTaskState(id) {
      Store.mutate(state => {
        const task = state.tasks.find(item => item.id === id);
        if (!task) throw new Error('Tarea no encontrada.');
        task.estado = task.estado === 'completada' ? 'pendiente' : 'completada';
      });
    }

    function upsertPart(payload) {
      const required = ['tipo', 'marca', 'modelo'];
      required.forEach(field => {
        if (!payload[field]) {
          throw new Error(`El campo ${field} es obligatorio.`);
        }
      });
      const stock = Utils.toInt(payload.stock, 0);
      if (stock < 0) throw new Error('El stock no puede ser negativo.');
      const precioCompra = Utils.toNumber(payload.precio_compra, 0);
      if (precioCompra < 0) throw new Error('El precio de compra no puede ser negativo.');
      const precioVenta = Utils.toNumber(payload.precio_venta_sugerido, 0);
      if (precioVenta < 0) throw new Error('El PVP sugerido no puede ser negativo.');
      const estado = payload.estado === 'usado' ? 'usado' : 'nuevo';
      Store.mutate(state => {
        if (payload.id) {
          const part = state.parts.find(item => item.id === payload.id);
          if (!part) throw new Error('Parte no encontrada.');
          Object.assign(part, {
            tipo: payload.tipo,
            marca: payload.marca,
            modelo: payload.modelo,
            tamano_o_peso: payload.tamano_o_peso || '',
            stock,
            estado,
            precio_compra: precioCompra,
            precio_venta_sugerido: precioVenta,
            url_compra: payload.url_compra || '',
            imagen: payload.imagen || part.imagen || PLACEHOLDER_IMG,
            notas: payload.notas || part.notas || '',
            movimientos: part.movimientos || []
          });
        } else {
          state.parts.push({
            id: Store.generateId('parts'),
            tipo: payload.tipo,
            marca: payload.marca,
            modelo: payload.modelo,
            tamano_o_peso: payload.tamano_o_peso || '',
            stock,
            estado,
            precio_compra: precioCompra,
            precio_venta_sugerido: precioVenta,
            url_compra: payload.url_compra || '',
            imagen: payload.imagen || PLACEHOLDER_IMG,
            notas: payload.notas || '',
            movimientos: []
          });
        }
      });
    }

    function duplicatePart(id) {
      Store.mutate(state => {
        const part = state.parts.find(item => item.id === id);
        if (!part) throw new Error('Parte no encontrada para duplicar.');
        const copy = { ...Utils.deepClone(part), id: Store.generateId('parts') };
        copy.modelo = `${copy.modelo} (copia)`;
        copy.movimientos = [];
        state.parts.push(copy);
      });
    }

    function adjustPartStock(id, delta, motivo) {
      Store.mutate(state => {
        const part = state.parts.find(item => item.id === id);
        if (!part) throw new Error('Parte no encontrada.');
        const nuevoStock = part.stock + delta;
        if (nuevoStock < 0) throw new Error('No hay stock suficiente para realizar la operación.');
        part.stock = nuevoStock;
        if (!Array.isArray(part.movimientos)) part.movimientos = [];
        part.movimientos.push({
          fecha: new Date().toISOString(),
          delta,
          motivo: motivo || ''
        });
      });
    }

    function deletePart(id) {
      Store.mutate(state => {
        const used = state.assemblies.some(assembly => {
          const ids = [
            assembly.part_barril,
            assembly.part_cana,
            assembly.part_punta,
            assembly.part_ala,
            ...(assembly.accesorios_ids || [])
          ];
          return ids.includes(id);
        });
        if (used) throw new Error('No se puede eliminar la parte: está asociada a un ensamblaje.');
        state.parts = state.parts.filter(part => part.id !== id);
      });
    }

    function upsertAssembly(payload) {
      const required = ['nombre', 'part_barril', 'part_cana', 'part_punta', 'part_ala'];
      required.forEach(field => {
        if (!payload[field]) throw new Error('Un ensamblaje requiere todas las partes principales.');
      });
      Store.mutate(state => {
        const accesorioIds = Array.isArray(payload.accesorios_ids)
          ? payload.accesorios_ids.filter(Boolean)
          : Utils.parseTags(payload.accesorios_ids);
        if (payload.id) {
          const assembly = state.assemblies.find(item => item.id === payload.id);
          if (!assembly) throw new Error('Ensamblaje no encontrado.');
          assembly.nombre = payload.nombre;
          assembly.part_barril = payload.part_barril;
          assembly.part_cana = payload.part_cana;
          assembly.part_punta = payload.part_punta;
          assembly.part_ala = payload.part_ala;
          assembly.accesorios_ids = accesorioIds;
          assembly.coste = Logic.computeAssemblyCost(assembly, state);
          assembly.pvp = payload.pvp
            ? Utils.toNumber(payload.pvp, assembly.coste)
            : Logic.computeSuggestedPvp(assembly, state);
          assembly.margen = Logic.computeMargin(assembly.pvp, assembly.coste);
          assembly.margen_porcentaje = Logic.marginPercent(assembly.margen, assembly.coste);
        } else {
          const baseAssembly = {
            nombre: payload.nombre,
            part_barril: payload.part_barril,
            part_cana: payload.part_cana,
            part_punta: payload.part_punta,
            part_ala: payload.part_ala,
            accesorios_ids: accesorioIds
          };
          const cost = Logic.computeAssemblyCost(baseAssembly, state);
          const pvp = payload.pvp
            ? Utils.toNumber(payload.pvp, cost)
            : Logic.computeSuggestedPvp(baseAssembly, state);
          const newAssembly = {
            id: Store.generateId('assemblies'),
            ...baseAssembly,
            coste: cost,
            pvp,
            margen: Logic.computeMargin(pvp, cost),
            margen_porcentaje: Logic.marginPercent(Logic.computeMargin(pvp, cost), cost)
          };
          state.assemblies.push(newAssembly);
        }
      });
    }

    function duplicateAssembly(id) {
      Store.mutate(state => {
        const assembly = state.assemblies.find(item => item.id === id);
        if (!assembly) throw new Error('Ensamblaje no encontrado.');
        const copy = { ...Utils.deepClone(assembly), id: Store.generateId('assemblies') };
        copy.nombre = `${copy.nombre} (copia)`;
        state.assemblies.push(copy);
      });
    }

    function deleteAssembly(id) {
      Store.mutate(state => {
        const used = state.orders.some(order => order.assembly_id === id);
        if (used) throw new Error('No se puede eliminar, hay pedidos asociados.');
        state.assemblies = state.assemblies.filter(assembly => assembly.id !== id);
      });
    }

    function ensureStockForOrder(assembly, quantity, state) {
      const parts = Logic.resolveAssemblyParts(assembly, state);
      const missing = parts.filter(part => part.stock < quantity);
      if (missing.length) {
        const detail = missing
          .map(part => `${part.marca} ${part.modelo} (stock ${part.stock})`)
          .join(', ');
        throw new Error(`Stock insuficiente para: ${detail}`);
      }
    }

    function decrementStockForOrder(assembly, quantity, state) {
      const partIds = [
        assembly.part_barril,
        assembly.part_cana,
        assembly.part_punta,
        assembly.part_ala,
        ...(assembly.accesorios_ids || [])
      ];
      partIds.forEach(partId => {
        const part = state.parts.find(item => item.id === partId);
        if (!part) return;
        part.stock -= quantity;
        if (!Array.isArray(part.movimientos)) part.movimientos = [];
        part.movimientos.push({
          fecha: new Date().toISOString(),
          delta: -quantity,
          motivo: 'Venta'
        });
      });
    }

    function upsertOrder(payload) {
      const quantity = Utils.toInt(payload.cantidad, 0);
      if (!payload.assembly_id) throw new Error('El pedido debe tener un ensamblaje asociado.');
      if (quantity <= 0) throw new Error('La cantidad debe ser mayor a cero.');
      Store.mutate(state => {
        const assembly = state.assemblies.find(item => item.id === payload.assembly_id);
        if (!assembly) throw new Error('Ensamblaje no encontrado.');
        const precioUnitario = Utils.toNumber(payload.precio_unitario, assembly.pvp);
        if (!payload.id) {
          ensureStockForOrder(assembly, quantity, state);
          decrementStockForOrder(assembly, quantity, state);
          const newOrder = {
            id: Store.generateId('orders'),
            assembly_id: assembly.id,
            cantidad: quantity,
            cliente: {
              nombre: payload.cliente?.nombre || '',
              email: payload.cliente?.email || '',
              telefono: payload.cliente?.telefono || '',
              direccion: payload.cliente?.direccion || ''
            },
            precio_unitario: precioUnitario,
            estado_envio: payload.estado_envio || 'pendiente',
            transportista: payload.transportista || '',
            tracking: payload.tracking || '',
            fecha: payload.fecha || new Date().toISOString().slice(0, 10),
            notas: payload.notas || '',
            pagado: Boolean(payload.pagado),
            ingreso_id: null
          };
          state.orders.push(newOrder);
          if (payload.autoIncome || payload.pagado) {
            const newIncome = {
              id: Store.generateId('incomes'),
              fecha: newOrder.fecha,
              concepto: `Venta ${newOrder.id}`,
              monto: Logic.round(precioUnitario * quantity),
              referencia: newOrder.id
            };
            state.incomes.push(newIncome);
            newOrder.pagado = true;
            newOrder.ingreso_id = newIncome.id;
          }
        } else {
          const order = state.orders.find(item => item.id === payload.id);
          if (!order) throw new Error('Pedido no encontrado.');
          const prevQty = order.cantidad;
          const deltaQty = quantity - prevQty;
          if (deltaQty > 0) {
            ensureStockForOrder(assembly, deltaQty, state);
            decrementStockForOrder(assembly, deltaQty, state);
          } else if (deltaQty < 0) {
            const partIds = [
              assembly.part_barril,
              assembly.part_cana,
              assembly.part_punta,
              assembly.part_ala,
              ...(assembly.accesorios_ids || [])
            ];
            partIds.forEach(partId => {
              const part = state.parts.find(item => item.id === partId);
              if (!part) return;
              part.stock += Math.abs(deltaQty);
              if (!Array.isArray(part.movimientos)) part.movimientos = [];
              part.movimientos.push({
                fecha: new Date().toISOString(),
                delta: Math.abs(deltaQty),
                motivo: 'Ajuste pedido'
              });
            });
          }
          order.assembly_id = assembly.id;
          order.cantidad = quantity;
          order.cliente = {
            nombre: payload.cliente?.nombre || '',
            email: payload.cliente?.email || '',
            telefono: payload.cliente?.telefono || '',
            direccion: payload.cliente?.direccion || ''
          };
          order.precio_unitario = precioUnitario;
          order.estado_envio = payload.estado_envio || order.estado_envio;
          order.transportista = payload.transportista || '';
          order.tracking = payload.tracking || '';
          order.fecha = payload.fecha || order.fecha;
          order.notas = payload.notas || '';
          order.pagado = Boolean(payload.pagado || order.pagado);
          if (payload.pagado && !order.ingreso_id) {
            const newIncome = {
              id: Store.generateId('incomes'),
              fecha: order.fecha,
              concepto: `Venta ${order.id}`,
              monto: Logic.round(order.precio_unitario * order.cantidad),
              referencia: order.id
            };
            state.incomes.push(newIncome);
            order.ingreso_id = newIncome.id;
          }
        }
      });
    }

    function updateOrderStatus(id, status) {
      Store.mutate(state => {
        const order = state.orders.find(item => item.id === id);
        if (!order) throw new Error('Pedido no encontrado.');
        order.estado_envio = status;
      });
    }

    function toggleOrderPaid(id) {
      Store.mutate(state => {
        const order = state.orders.find(item => item.id === id);
        if (!order) throw new Error('Pedido no encontrado.');
        order.pagado = !order.pagado;
        if (order.pagado) {
          if (!order.ingreso_id) {
            const total = Logic.round(order.precio_unitario * order.cantidad);
            const income = {
              id: Store.generateId('incomes'),
              fecha: order.fecha,
              concepto: `Venta ${order.id}`,
              monto: total,
              referencia: order.id
            };
            state.incomes.push(income);
            order.ingreso_id = income.id;
          }
        } else if (order.ingreso_id) {
          state.incomes = state.incomes.filter(income => income.id !== order.ingreso_id);
          order.ingreso_id = null;
        }
      });
    }

    function deleteOrder(id) {
      Store.mutate(state => {
        const index = state.orders.findIndex(order => order.id === id);
        if (index === -1) throw new Error('Pedido no encontrado.');
        const [order] = state.orders.splice(index, 1);
        const assembly = state.assemblies.find(item => item.id === order.assembly_id);
        if (assembly) {
          const partIds = [
            assembly.part_barril,
            assembly.part_cana,
            assembly.part_punta,
            assembly.part_ala,
            ...(assembly.accesorios_ids || [])
          ];
          partIds.forEach(partId => {
            const part = state.parts.find(item => item.id === partId);
            if (!part) return;
            part.stock += order.cantidad;
            if (!Array.isArray(part.movimientos)) part.movimientos = [];
            part.movimientos.push({
              fecha: new Date().toISOString(),
              delta: order.cantidad,
              motivo: 'Cancelación pedido'
            });
          });
        }
        if (order.ingreso_id) {
          state.incomes = state.incomes.filter(income => income.id !== order.ingreso_id);
        }
      });
    }

    function upsertExpense(payload) {
      const monto = Utils.toNumber(payload.monto, 0);
      if (monto < 0) throw new Error('El monto debe ser positivo.');
      Store.mutate(state => {
        if (payload.id) {
          const expense = state.expenses.find(item => item.id === payload.id);
          if (!expense) throw new Error('Gasto no encontrado.');
          Object.assign(expense, {
            fecha: payload.fecha || expense.fecha,
            concepto: payload.concepto || '',
            categoria: payload.categoria || '',
            monto,
            referencia: payload.referencia || ''
          });
        } else {
          state.expenses.push({
            id: Store.generateId('expenses'),
            fecha: payload.fecha || new Date().toISOString().slice(0, 10),
            concepto: payload.concepto || '',
            categoria: payload.categoria || '',
            monto,
            referencia: payload.referencia || ''
          });
        }
      });
    }

    function deleteExpense(id) {
      Store.mutate(state => {
        state.expenses = state.expenses.filter(item => item.id !== id);
      });
    }

    function upsertIncome(payload) {
      const monto = Utils.toNumber(payload.monto, 0);
      if (monto < 0) throw new Error('El monto debe ser positivo.');
      Store.mutate(state => {
        if (payload.id) {
          const income = state.incomes.find(item => item.id === payload.id);
          if (!income) throw new Error('Ingreso no encontrado.');
          Object.assign(income, {
            fecha: payload.fecha || income.fecha,
            concepto: payload.concepto || '',
            monto,
            referencia: payload.referencia || ''
          });
        } else {
          state.incomes.push({
            id: Store.generateId('incomes'),
            fecha: payload.fecha || new Date().toISOString().slice(0, 10),
            concepto: payload.concepto || '',
            monto,
            referencia: payload.referencia || ''
          });
        }
      });
    }

    function deleteIncome(id) {
      Store.mutate(state => {
        state.incomes = state.incomes.filter(item => item.id !== id);
      });
    }

    function updateSettings(payload) {
      if (!payload.moneda) throw new Error('La moneda es obligatoria.');
      if (!payload.regla_pvp) throw new Error('La regla de PVP es obligatoria.');
      const threshold = Utils.toInt(payload.umbral_bajo_stock, 0);
      if (threshold < 0) throw new Error('El umbral de stock debe ser mayor o igual a cero.');
      Store.mutate(state => {
        state.settings.moneda = payload.moneda;
        state.settings.regla_pvp = payload.regla_pvp;
        state.settings.umbral_bajo_stock = threshold;
      });
    }

    return {
      upsertTask,
      duplicateTask,
      deleteTask,
      toggleTaskState,
      upsertPart,
      duplicatePart,
      adjustPartStock,
      deletePart,
      upsertAssembly,
      duplicateAssembly,
      deleteAssembly,
      upsertOrder,
      updateOrderStatus,
      toggleOrderPaid,
      deleteOrder,
      upsertExpense,
      deleteExpense,
      upsertIncome,
      deleteIncome,
      updateSettings
    };
  })();

  // ---------------------------
  // Notificaciones (toasts)
  // ---------------------------
  const Toast = (() => {
    const container = document.getElementById('toast-container');
    const DEFAULT_TIMEOUT = 3600;

    function createToast({ title, message, type = 'success', timeout = DEFAULT_TIMEOUT }) {
      const toast = document.createElement('div');
      toast.className = `toast ${type}`;
      toast.innerHTML = `
        <strong>${title || (type === 'success' ? 'Hecho' : 'Aviso')}</strong>
        <span>${message}</span>
        <button type="button" class="toast-dismiss" aria-label="Cerrar notificación">×</button>
      `;
      container.appendChild(toast);
      const remove = () => {
        if (toast.isConnected) {
          container.removeChild(toast);
        }
      };
      const timer = setTimeout(remove, timeout);
      toast.querySelector('.toast-dismiss').addEventListener('click', () => {
        clearTimeout(timer);
        remove();
      });
    }

    return {
      success(message, title = 'Hecho') {
        createToast({ message, title, type: 'success' });
      },
      error(message, title = 'Error') {
        createToast({ message, title, type: 'error', timeout: 5200 });
      },
      info(message, title = 'Info') {
        createToast({ message, title, type: 'info' });
      }
    };
  })();

  // ---------------------------
  // Modal reutilizable
  // ---------------------------
  const Modal = (() => {
    const modalRoot = document.getElementById('modal-root');
    const template = document.getElementById('modal-template');
    let currentModal = null;

    function close() {
      if (currentModal) {
        modalRoot.classList.remove('active');
        modalRoot.innerHTML = '';
        currentModal = null;
      }
    }

    function open({ title, onSubmit, render, submitLabel = 'Guardar', cancelLabel = 'Cancelar' }) {
      close();
      const instance = template.content.cloneNode(true);
      const backdrop = instance.querySelector('.modal-backdrop');
      const modal = instance.querySelector('.modal');
      const form = instance.querySelector('form');
      const titleEl = instance.querySelector('.modal-title');
      const closeBtn = instance.querySelector('.modal-close');

      titleEl.textContent = title;
      form.innerHTML = '';

      const content = render();
      form.appendChild(content);

      const footer = document.createElement('div');
      footer.className = 'modal-footer';
      const cancelButton = document.createElement('button');
      cancelButton.type = 'button';
      cancelButton.textContent = cancelLabel;
      cancelButton.addEventListener('click', close);
      const submitButton = document.createElement('button');
      submitButton.type = 'submit';
      submitButton.className = 'primary';
      submitButton.textContent = submitLabel;
      footer.appendChild(cancelButton);
      footer.appendChild(submitButton);
      form.appendChild(footer);

      closeBtn.addEventListener('click', close);
      backdrop.addEventListener('click', event => {
        if (event.target === backdrop) close();
      });
      form.addEventListener('submit', event => {
        event.preventDefault();
        const formData = new FormData(form);
        try {
          onSubmit(formData, { close });
        } catch (error) {
          Toast.error(error.message || 'No se pudo completar la operación.');
        }
      });

      modalRoot.appendChild(instance);
      modalRoot.classList.add('active');
      currentModal = modal;
      const firstInput = modal.querySelector('input, select, textarea, button');
      if (firstInput) firstInput.focus();

      const keyHandler = event => {
        if (event.key === 'Escape') {
          close();
          document.removeEventListener('keydown', keyHandler);
        }
      };
      document.addEventListener('keydown', keyHandler, { once: true });
    }

    return { open, close };
  })();

  // ---------------------------
  // Importación / exportación
  // ---------------------------
  const IO = (() => {
    function exportJson(state) {
      const content = JSON.stringify(state, null, 2);
      Utils.downloadFile(`darts-manager-${new Date().toISOString().slice(0, 10)}.json`, content, 'application/json');
    }

    function flattenOrder(order, state) {
      const assembly = state.assemblies.find(item => item.id === order.assembly_id);
      return {
        id: order.id,
        assembly_id: order.assembly_id,
        assembly_nombre: assembly?.nombre || '',
        cantidad: order.cantidad,
        precio_unitario: order.precio_unitario,
        total: Logic.round(order.precio_unitario * order.cantidad),
        estado_envio: order.estado_envio,
        transportista: order.transportista,
        tracking: order.tracking,
        fecha: order.fecha,
        cliente_nombre: order.cliente?.nombre || '',
        cliente_email: order.cliente?.email || '',
        cliente_telefono: order.cliente?.telefono || '',
        cliente_direccion: order.cliente?.direccion || '',
        pagado: order.pagado ? 'sí' : 'no'
      };
    }

    function exportCsv(state) {
      const collections = [
        { key: 'parts', label: 'partes' },
        { key: 'assemblies', label: 'ensamblajes' },
        { key: 'orders', label: 'pedidos' },
        { key: 'expenses', label: 'gastos' },
        { key: 'incomes', label: 'ingresos' }
      ];
      collections.forEach(({ key, label }) => {
        let rows = state[key];
        if (key === 'orders') {
          rows = state.orders.map(order => flattenOrder(order, state));
        }
        if (!rows.length) return;
        const csv = Utils.objectsToCsv(rows.map(item => ({ ...item })));
        Utils.downloadFile(`darts-${label}.csv`, csv, 'text/csv');
      });
      Toast.success('CSV exportado por colección.');
    }

    function exportReportsCsv(reports) {
      const rows = [
        { kpi: 'Valor stock coste', valor: reports.stockValue },
        { kpi: 'Margen medio (%)', valor: reports.averageMargin },
        { kpi: 'Pedidos pendientes', valor: reports.ordersByStatus.pendiente || 0 },
        { kpi: 'Pedidos enviados', valor: reports.ordersByStatus.enviado || 0 },
        { kpi: 'Pedidos entregados', valor: reports.ordersByStatus.entregado || 0 },
        { kpi: 'Pedidos devueltos', valor: reports.ordersByStatus.devuelto || 0 },
        { kpi: 'Beneficio neto', valor: reports.netProfit }
      ];
      const csv = Utils.objectsToCsv(rows);
      Utils.downloadFile('darts-reportes.csv', csv, 'text/csv');
    }

    function importJson(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(reader.result);
            resolve(parsed);
          } catch (error) {
            reject(new Error('JSON inválido.'));
          }
        };
        reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
        reader.readAsText(file);
      });
    }

    return {
      exportJson,
      exportCsv,
      importJson,
      exportReportsCsv
    };
  })();

  // ---------------------------
  // Módulo de UI y renderizado
  // ---------------------------
  const UI = (() => {
    const PER_PAGE = 8;
    const uiState = {
      globalSearch: '',
      pagination: {
        tasks: 1,
        parts: 1,
        assemblies: 1,
        orders: 1,
        finance: 1,
        reportParts: 1,
        reportAssemblies: 1
      },
      filters: {
        tasks: { estado: '', prioridad: '', tag: '', orden: 'fecha' },
        parts: { tipo: '', estado: '', search: '' },
        orders: { estado: '', search: '' },
        finance: { tipo: 'incomes', categoria: '', desde: '', hasta: '' }
      },
      sort: {
        tasks: { key: 'vencimiento', direction: 'asc' },
        parts: { key: 'marca', direction: 'asc' },
        assemblies: { key: 'nombre', direction: 'asc' },
        orders: { key: 'fecha', direction: 'desc' },
        finance: { key: 'fecha', direction: 'desc' }
      },
      selectedOrders: new Set(),
      reportsSnapshot: {},
      currentState: Store.getState()
    };

    const elements = {
      tabs: Array.from(document.querySelectorAll('.tab')),
      views: Array.from(document.querySelectorAll('.view')),
      globalSearch: document.getElementById('global-search'),
      themeToggle: document.getElementById('theme-toggle'),
      loadDemo: document.getElementById('load-demo'),
      reset: document.getElementById('reset-app'),
      exportJson: document.getElementById('export-json'),
      exportCsv: document.getElementById('export-csv'),
      importJson: document.getElementById('import-json'),
      fileInput: document.getElementById('file-input'),
      tasksFilters: document.getElementById('tasks-filters'),
      partsFilters: document.getElementById('parts-filters'),
      ordersFilters: document.getElementById('orders-filters'),
      financeFilters: document.getElementById('finance-filters'),
      tasksTable: document.getElementById('tasks-table'),
      partsTable: document.getElementById('parts-table'),
      assembliesTable: document.getElementById('assemblies-table'),
      ordersTable: document.getElementById('orders-table'),
      financeTable: document.getElementById('finance-table'),
      financeSummary: document.getElementById('finance-summary'),
      tasksPagination: document.getElementById('tasks-pagination'),
      partsPagination: document.getElementById('parts-pagination'),
      assembliesPagination: document.getElementById('assemblies-pagination'),
      ordersPagination: document.getElementById('orders-pagination'),
      financePagination: document.getElementById('finance-pagination'),
      printArea: document.getElementById('print-area'),
      kpiStockValue: document.getElementById('kpi-stock-value'),
      kpiAverageMargin: document.getElementById('kpi-average-margin'),
      kpiOrdersStatus: document.getElementById('kpi-orders-status'),
      kpiNetProfit: document.getElementById('kpi-net-profit'),
      chartIncomeExpense: document.getElementById('chart-income-expense'),
      chartTopParts: document.getElementById('chart-top-parts'),
      reportTopParts: document.getElementById('report-top-parts'),
      reportTopAssemblies: document.getElementById('report-top-assemblies'),
      settingsForm: document.getElementById('settings-form')
    };

    function setPagination(view, page) {
      uiState.pagination[view] = page;
    }

    function resetPagination() {
      Object.keys(uiState.pagination).forEach(key => {
        uiState.pagination[key] = 1;
      });
    }

    function paginate(list, viewKey) {
      const page = uiState.pagination[viewKey] || 1;
      const totalPages = Math.max(1, Math.ceil(list.length / PER_PAGE));
      const clampedPage = Utils.clamp(page, 1, totalPages);
      uiState.pagination[viewKey] = clampedPage;
      const start = (clampedPage - 1) * PER_PAGE;
      return {
        items: list.slice(start, start + PER_PAGE),
        totalPages,
        page: clampedPage
      };
    }

    function renderPagination(container, viewKey, totalPages, current) {
      if (!container) return;
      if (totalPages <= 1) {
        container.innerHTML = '';
        return;
      }
      let html = `<span>Página ${current} de ${totalPages}</span>`;
      html += `<button type="button" data-pagination="${viewKey}" data-page="${current - 1}" ${current === 1 ? 'disabled' : ''}>Anterior</button>`;
      html += `<button type="button" data-pagination="${viewKey}" data-page="${current + 1}" ${current === totalPages ? 'disabled' : ''}>Siguiente</button>`;
      container.innerHTML = html;
    }

    function getFilteredTasks(state) {
      const search = uiState.globalSearch;
      const filters = uiState.filters.tasks;
      let list = [...state.tasks];
      if (filters.estado) {
        list = list.filter(task => task.estado === filters.estado);
      }
      if (filters.prioridad) {
        list = list.filter(task => task.prioridad === filters.prioridad);
      }
      if (filters.tag) {
        list = list.filter(task => (task.tags || []).some(tag => Utils.stringIncludes(tag, filters.tag)));
      }
      if (search) {
        list = list.filter(task => {
          const haystack = [task.titulo, (task.tags || []).join(' '), task.estado].join(' ');
          return Utils.stringIncludes(haystack, search);
        });
      }
      const sortKey = uiState.sort.tasks.key;
      const direction = uiState.sort.tasks.direction;
      const priorityOrder = { alta: 3, media: 2, baja: 1 };
      list.sort((a, b) => {
        let compare = 0;
        if (sortKey === 'prioridad') {
          compare = (priorityOrder[a.prioridad] || 0) - (priorityOrder[b.prioridad] || 0);
        } else if (sortKey === 'titulo') {
          compare = a.titulo.localeCompare(b.titulo);
        } else {
          const da = Utils.parseDate(a.vencimiento) || new Date('2100-01-01');
          const db = Utils.parseDate(b.vencimiento) || new Date('2100-01-01');
          compare = da - db;
        }
        return direction === 'asc' ? compare : -compare;
      });
      return list;
    }

    function renderTasks(state) {
      const data = getFilteredTasks(state);
      const { items, totalPages, page } = paginate(data, 'tasks');
      if (!items.length) {
        elements.tasksTable.innerHTML = '<p>No hay tareas registradas.</p>';
      } else {
        const rows = items
          .map(task => {
            const tags = (task.tags || []).map(tag => `<span class="chip">${tag}</span>`).join('');
            return `
              <tr data-id="${task.id}">
                <td>${task.titulo}</td>
                <td>${Utils.formatDate(task.vencimiento)}</td>
                <td><span class="chip priority-${task.prioridad}">${Utils.capitalise(task.prioridad)}</span></td>
                <td><span class="chip status-chip" data-status="${task.estado}">${Utils.capitalise(task.estado)}</span></td>
                <td>${tags || '—'}</td>
                <td>
                  <div class="inline-actions">
                    <button type="button" data-action="task-complete" data-id="${task.id}">${task.estado === 'completada' ? 'Desmarcar' : 'Completar'}</button>
                    <button type="button" data-action="task-edit" data-id="${task.id}">Editar</button>
                    <button type="button" data-action="task-duplicate" data-id="${task.id}">Duplicar</button>
                    <button type="button" data-action="task-delete" data-id="${task.id}">Eliminar</button>
                  </div>
                </td>
              </tr>
            `;
          })
          .join('');
        elements.tasksTable.innerHTML = `
          <table aria-label="Listado de tareas">
            <thead>
              <tr>
                <th><button type="button" class="sort-trigger" data-view="tasks" data-key="titulo">Tarea</button></th>
                <th><button type="button" class="sort-trigger" data-view="tasks" data-key="vencimiento">Vencimiento</button></th>
                <th><button type="button" class="sort-trigger" data-view="tasks" data-key="prioridad">Prioridad</button></th>
                <th>Estado</th>
                <th>Tags</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        `;
      }
      renderPagination(elements.tasksPagination, 'tasks', totalPages, page);
    }

    function renderParts(state) {
      const filters = uiState.filters.parts;
      let list = [...state.parts];
      if (filters.tipo) {
        list = list.filter(part => part.tipo === filters.tipo);
      }
      if (filters.estado) {
        list = list.filter(part => part.estado === filters.estado);
      }
      if (filters.search) {
        list = list.filter(part => {
          const text = `${part.marca} ${part.modelo} ${part.notas} ${part.estado}`;
          return Utils.stringIncludes(text, filters.search);
        });
      }
      if (uiState.globalSearch) {
        list = list.filter(part => {
          const text = `${part.marca} ${part.modelo} ${part.notas} ${part.tipo} ${part.estado}`;
          return Utils.stringIncludes(text, uiState.globalSearch);
        });
      }
      const sort = uiState.sort.parts;
      const accessor = {
        marca: part => part.marca,
        stock: part => part.stock,
        precio_compra: part => part.precio_compra,
        tipo: part => part.tipo
      }[sort.key] || (part => part.marca);
      list.sort((a, b) => {
        const va = accessor(a);
        const vb = accessor(b);
        if (va < vb) return sort.direction === 'asc' ? -1 : 1;
        if (va > vb) return sort.direction === 'asc' ? 1 : -1;
        return 0;
      });
      const { items, totalPages, page } = paginate(list, 'parts');
      if (!items.length) {
        elements.partsTable.innerHTML = '<p>No hay partes registradas.</p>';
      } else {
        const rows = items
          .map(part => {
            const estadoTexto = part.estado === 'usado' ? 'Usado' : 'Nuevo';
            const benefit = Logic.round(part.precio_venta_sugerido - part.precio_compra);
            const lowStock = part.stock <= state.settings.umbral_bajo_stock;
            return `
              <tr data-id="${part.id}">
                <td><img src="${part.imagen || PLACEHOLDER_IMG}" alt="${part.marca} ${part.modelo}" class="thumb"></td>
                <td>${Utils.capitalise(part.tipo)}</td>
                <td>${part.marca}</td>
                <td>${part.modelo}</td>
                <td>${estadoTexto}</td>
                <td>${part.tamano_o_peso || '-'}</td>
                <td class="${lowStock ? 'stock-low' : ''}">${part.stock}</td>
                <td>${Utils.formatCurrency(part.precio_compra, state.settings.moneda)}</td>
                <td>${Utils.formatCurrency(part.precio_venta_sugerido, state.settings.moneda)}</td>
                <td>${Utils.formatCurrency(benefit, state.settings.moneda)}</td>
                <td>
                  <div class="inline-actions">
                    <button type="button" data-action="part-edit" data-id="${part.id}">Editar</button>
                    <button type="button" data-action="part-stock-in" data-id="${part.id}">Entrada</button>
                    <button type="button" data-action="part-stock-out" data-id="${part.id}">Salida</button>
                    <button type="button" data-action="part-duplicate" data-id="${part.id}">Duplicar</button>
                    <button type="button" data-action="part-delete" data-id="${part.id}">Eliminar</button>
                    <button type="button" data-action="part-open-url" data-url="${part.url_compra || ''}">Comprar</button>
                  </div>
                </td>
              </tr>
            `;
          })
          .join('');
        elements.partsTable.innerHTML = `
          <table aria-label="Inventario de partes">
            <thead>
              <tr>
                <th>Imagen</th>
                <th><button type="button" class="sort-trigger" data-view="parts" data-key="tipo">Tipo</button></th>
                <th><button type="button" class="sort-trigger" data-view="parts" data-key="marca">Marca</button></th>
                <th>Modelo</th>
                <th>Estado</th>
                <th>Tamaño/Peso</th>
                <th><button type="button" class="sort-trigger" data-view="parts" data-key="stock">Stock</button></th>
                <th><button type="button" class="sort-trigger" data-view="parts" data-key="precio_compra">Precio compra</button></th>
                <th>PVP sugerido</th>
                <th>Beneficio</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        `;
      }
      renderPagination(elements.partsPagination, 'parts', totalPages, page);
    }

    function renderAssemblies(state) {
      let list = [...state.assemblies];
      if (uiState.globalSearch) {
        list = list.filter(assembly => Utils.stringIncludes(assembly.nombre, uiState.globalSearch));
      }
      const sort = uiState.sort.assemblies;
      const accessor = {
        nombre: assembly => assembly.nombre,
        coste: assembly => assembly.coste,
        margen: assembly => assembly.margen
      }[sort.key] || (assembly => assembly.nombre);
      list.sort((a, b) => {
        const va = accessor(a);
        const vb = accessor(b);
        if (va < vb) return sort.direction === 'asc' ? -1 : 1;
        if (va > vb) return sort.direction === 'asc' ? 1 : -1;
        return 0;
      });
      const { items, totalPages, page } = paginate(list, 'assemblies');
      if (!items.length) {
        elements.assembliesTable.innerHTML = '<p>No hay ensamblajes registrados.</p>';
      } else {
        const rows = items
          .map(assembly => {
            const barrel = Logic.resolvePart(assembly.part_barril, state);
            const photo = barrel?.imagen || PLACEHOLDER_IMG;
            return `
              <tr data-id="${assembly.id}">
                <td><img src="${photo}" alt="${assembly.nombre}" class="thumb"></td>
                <td>${assembly.nombre}</td>
                <td>${Utils.formatCurrency(assembly.coste, state.settings.moneda)}</td>
                <td>${Utils.formatCurrency(assembly.pvp, state.settings.moneda)}</td>
                <td>${Utils.formatCurrency(assembly.margen, state.settings.moneda)} (${Utils.formatNumber(assembly.margen_porcentaje || 0)}%)</td>
                <td>
                  <div class="inline-actions">
                    <button type="button" data-action="assembly-edit" data-id="${assembly.id}">Editar</button>
                    <button type="button" data-action="assembly-duplicate" data-id="${assembly.id}">Duplicar</button>
                    <button type="button" data-action="assembly-delete" data-id="${assembly.id}">Eliminar</button>
                  </div>
                </td>
              </tr>
            `;
          })
          .join('');
        elements.assembliesTable.innerHTML = `
          <table aria-label="Ensamblajes">
            <thead>
              <tr>
                <th>Imagen</th>
                <th><button type="button" class="sort-trigger" data-view="assemblies" data-key="nombre">Nombre</button></th>
                <th><button type="button" class="sort-trigger" data-view="assemblies" data-key="coste">Coste</button></th>
                <th>PVP</th>
                <th><button type="button" class="sort-trigger" data-view="assemblies" data-key="margen">Margen</button></th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        `;
      }
      renderPagination(elements.assembliesPagination, 'assemblies', totalPages, page);
    }

    function renderOrders(state) {
      const filters = uiState.filters.orders;
      let list = [...state.orders];
      if (filters.estado) {
        list = list.filter(order => order.estado_envio === filters.estado);
      }
      if (filters.search) {
        list = list.filter(order => {
          const assembly = state.assemblies.find(item => item.id === order.assembly_id);
          const text = `${order.cliente?.nombre || ''} ${assembly?.nombre || ''} ${order.id}`;
          return Utils.stringIncludes(text, filters.search);
        });
      }
      if (uiState.globalSearch) {
        list = list.filter(order => {
          const assembly = state.assemblies.find(item => item.id === order.assembly_id);
          const text = `${order.cliente?.nombre || ''} ${assembly?.nombre || ''} ${order.id}`;
          return Utils.stringIncludes(text, uiState.globalSearch);
        });
      }
      const sort = uiState.sort.orders;
      const accessor = {
        fecha: order => order.fecha,
        cantidad: order => order.cantidad,
        estado_envio: order => order.estado_envio,
        assembly: order => (state.assemblies.find(item => item.id === order.assembly_id)?.nombre || '')
      }[sort.key] || (order => order.fecha);
      list.sort((a, b) => {
        const va = accessor(a);
        const vb = accessor(b);
        if (va < vb) return sort.direction === 'asc' ? -1 : 1;
        if (va > vb) return sort.direction === 'asc' ? 1 : -1;
        return 0;
      });
      const { items, totalPages, page } = paginate(list, 'orders');
      if (!items.length) {
        elements.ordersTable.innerHTML = '<p>No hay pedidos registrados.</p>';
      } else {
        const rows = items
          .map(order => {
            const assembly = state.assemblies.find(item => item.id === order.assembly_id);
            const total = Logic.round(order.precio_unitario * order.cantidad);
            const checked = uiState.selectedOrders.has(order.id) ? 'checked' : '';
            return `
              <tr data-id="${order.id}">
                <td><input type="checkbox" data-action="order-select" data-id="${order.id}" ${checked}></td>
                <td>${order.id}</td>
                <td>${assembly?.nombre || '—'}</td>
                <td>${order.cantidad}</td>
                <td>${order.cliente?.nombre || '—'}</td>
                <td>${Utils.formatCurrency(order.precio_unitario, state.settings.moneda)}</td>
                <td>${Utils.formatCurrency(total, state.settings.moneda)}</td>
                <td><span class="chip status-chip" data-status="${order.estado_envio}">${Utils.capitalise(order.estado_envio)}</span></td>
                <td>${order.transportista || '—'}<br>${order.tracking || ''}</td>
                <td>${Utils.formatDate(order.fecha)}</td>
                <td>
                  <div class="inline-actions">
                    <button type="button" data-action="order-status" data-status="pendiente" data-id="${order.id}">Pendiente</button>
                    <button type="button" data-action="order-status" data-status="enviado" data-id="${order.id}">Enviado</button>
                    <button type="button" data-action="order-status" data-status="entregado" data-id="${order.id}">Entregado</button>
                    <button type="button" data-action="order-status" data-status="devuelto" data-id="${order.id}">Devuelto</button>
                    <button type="button" data-action="order-paid" data-id="${order.id}">${order.pagado ? 'Marcar impago' : 'Marcar pagado'}</button>
                    <button type="button" data-action="order-edit" data-id="${order.id}">Editar</button>
                    <button type="button" data-action="order-delete" data-id="${order.id}">Eliminar</button>
                  </div>
                </td>
              </tr>
            `;
          })
          .join('');
        elements.ordersTable.innerHTML = `
          <table aria-label="Pedidos y envíos">
            <thead>
              <tr>
                <th></th>
                <th>ID</th>
                <th><button type="button" class="sort-trigger" data-view="orders" data-key="assembly">Ensamblaje</button></th>
                <th><button type="button" class="sort-trigger" data-view="orders" data-key="cantidad">Cantidad</button></th>
                <th>Cliente</th>
                <th>Precio</th>
                <th>Total</th>
                <th><button type="button" class="sort-trigger" data-view="orders" data-key="estado_envio">Estado</button></th>
                <th>Transporte</th>
                <th><button type="button" class="sort-trigger" data-view="orders" data-key="fecha">Fecha</button></th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        `;
      }
      renderPagination(elements.ordersPagination, 'orders', totalPages, page);
    }

    function renderFinance(state) {
      const filters = uiState.filters.finance;
      const type = filters.tipo;
      const list = type === 'incomes' ? state.incomes : state.expenses;
      let filtered = [...list];
      if (filters.categoria && type === 'expenses') {
        filtered = filtered.filter(item => Utils.stringIncludes(item.categoria, filters.categoria));
      }
      if (filters.categoria && type === 'incomes') {
        filtered = filtered.filter(item => Utils.stringIncludes(item.referencia, filters.categoria));
      }
      if (filters.desde) {
        filtered = filtered.filter(item => item.fecha >= filters.desde);
      }
      if (filters.hasta) {
        filtered = filtered.filter(item => item.fecha <= filters.hasta);
      }
      if (uiState.globalSearch) {
        filtered = filtered.filter(item => Utils.stringIncludes(JSON.stringify(item), uiState.globalSearch));
      }
      const sort = uiState.sort.finance;
      filtered.sort((a, b) => {
        if (sort.key === 'fecha') {
          return sort.direction === 'asc' ? a.fecha.localeCompare(b.fecha) : b.fecha.localeCompare(a.fecha);
        }
        const va = Utils.toNumber(a.monto, 0);
        const vb = Utils.toNumber(b.monto, 0);
        if (va < vb) return sort.direction === 'asc' ? -1 : 1;
        if (va > vb) return sort.direction === 'asc' ? 1 : -1;
        return 0;
      });
      const { items, totalPages, page } = paginate(filtered, 'finance');
      if (!items.length) {
        elements.financeTable.innerHTML = '<p>No hay movimientos en el periodo seleccionado.</p>';
      } else {
        const rows = items
          .map(item => `
            <tr data-id="${item.id}">
              <td>${Utils.formatDate(item.fecha)}</td>
              <td>${item.concepto || '—'}</td>
              <td>${Utils.formatCurrency(item.monto, state.settings.moneda)}</td>
              <td>${type === 'expenses' ? item.categoria || '—' : item.referencia || '—'}</td>
              <td>
                <div class="inline-actions">
                  <button type="button" data-action="${type === 'expenses' ? 'expense-edit' : 'income-edit'}" data-id="${item.id}">Editar</button>
                  <button type="button" data-action="${type === 'expenses' ? 'expense-delete' : 'income-delete'}" data-id="${item.id}">Eliminar</button>
                </div>
              </td>
            </tr>
          `)
          .join('');
        elements.financeTable.innerHTML = `
          <table aria-label="${type === 'expenses' ? 'Gastos' : 'Ingresos'}">
            <thead>
              <tr>
                <th><button type="button" class="sort-trigger" data-view="finance" data-key="fecha">Fecha</button></th>
                <th>Concepto</th>
                <th><button type="button" class="sort-trigger" data-view="finance" data-key="monto">Monto</button></th>
                <th>${type === 'expenses' ? 'Categoría' : 'Referencia'}</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        `;
      }
      renderPagination(elements.financePagination, 'finance', totalPages, page);

      const incomesTotal = Logic.totalIncomes(state.incomes);
      const expensesTotal = Logic.totalExpenses(state.expenses);
      const net = Logic.round(incomesTotal - expensesTotal);
      elements.financeSummary.innerHTML = `
        <article class="summary-card">
          <h3>Ingresos</h3>
          <strong>${Utils.formatCurrency(incomesTotal, state.settings.moneda)}</strong>
        </article>
        <article class="summary-card">
          <h3>Gastos</h3>
          <strong>${Utils.formatCurrency(expensesTotal, state.settings.moneda)}</strong>
        </article>
        <article class="summary-card">
          <h3>Balance</h3>
          <strong>${Utils.formatCurrency(net, state.settings.moneda)}</strong>
        </article>
      `;
    }

    function renderSettings(state) {
      const form = elements.settingsForm;
      form.moneda.value = state.settings.moneda || '€';
      form.regla_pvp.value = state.settings.regla_pvp || '';
      form.umbral_bajo_stock.value = state.settings.umbral_bajo_stock ?? 0;
    }

    function drawIncomeExpenseChart(state) {
      const ctx = elements.chartIncomeExpense.getContext('2d');
      ctx.clearRect(0, 0, elements.chartIncomeExpense.width, elements.chartIncomeExpense.height);
      const incomeData = Logic.collectMonthlyTotals(state.incomes);
      const expenseData = Logic.collectMonthlyTotals(state.expenses);
      const labels = Array.from(
        new Set([...incomeData.map(([label]) => label), ...expenseData.map(([label]) => label)])
      ).sort();
      const incomes = labels.map(label => {
        const entry = incomeData.find(item => item[0] === label);
        return entry ? entry[1] : 0;
      });
      const expenses = labels.map(label => {
        const entry = expenseData.find(item => item[0] === label);
        return entry ? entry[1] : 0;
      });
      const padding = 40;
      const width = elements.chartIncomeExpense.width;
      const height = elements.chartIncomeExpense.height;
      const maxValue = Math.max(...incomes, ...expenses, 10);
      const scale = (height - padding * 2) / maxValue;
      ctx.strokeStyle = '#888';
      ctx.beginPath();
      ctx.moveTo(padding, padding);
      ctx.lineTo(padding, height - padding);
      ctx.lineTo(width - padding, height - padding);
      ctx.stroke();
      const groupWidth = (width - padding * 2) / (labels.length || 1);
      const barWidth = (groupWidth - 12) / 2;
      labels.forEach((label, index) => {
        const x = padding + index * groupWidth;
        const incomeValue = incomes[index];
        const expenseValue = expenses[index];
        const incomeHeight = incomeValue * scale;
        const expenseHeight = expenseValue * scale;
        ctx.fillStyle = '#1f9958';
        ctx.fillRect(
          x + 6,
          height - padding - incomeHeight,
          barWidth,
          incomeHeight
        );
        ctx.fillStyle = '#d64545';
        ctx.fillRect(
          x + 6 + barWidth + 4,
          height - padding - expenseHeight,
          barWidth,
          expenseHeight
        );
        ctx.fillStyle = '#888';
        ctx.font = '12px sans-serif';
        ctx.fillText(label, x + 4, height - padding + 14);
      });
    }

    function drawTopPartsChart(state) {
      const ctx = elements.chartTopParts.getContext('2d');
      ctx.clearRect(0, 0, elements.chartTopParts.width, elements.chartTopParts.height);
      const consumption = Logic.collectPartConsumption(state).slice(0, 6);
      const width = elements.chartTopParts.width;
      const height = elements.chartTopParts.height;
      const padding = 40;
      const maxValue = Math.max(...consumption.map(item => item.cantidad), 1);
      const barHeight = (height - padding * 2) / (consumption.length || 1) - 10;
      consumption.forEach((item, index) => {
        const y = padding + index * (barHeight + 10);
        const barWidth = ((width - padding * 2) * item.cantidad) / maxValue;
        ctx.fillStyle = '#2b73ff';
        ctx.fillRect(padding, y, barWidth, barHeight);
        ctx.fillStyle = '#fff';
        ctx.font = '12px sans-serif';
        ctx.fillText(`${item.part.marca} ${item.part.modelo} (${item.cantidad})`, padding + 6, y + barHeight / 1.6);
      });
    }

    function renderReports(state) {
      const stockValue = Logic.round(
        state.parts.reduce((acc, part) => acc + part.stock * Utils.toNumber(part.precio_compra, 0), 0)
      );
      const averageMargin =
        state.assemblies.length === 0
          ? 0
          : Logic.round(
              state.assemblies.reduce((acc, assembly) => acc + (assembly.margen_porcentaje || 0), 0) /
                state.assemblies.length
            );
      const ordersByStatus = state.orders.reduce((acc, order) => {
        acc[order.estado_envio] = (acc[order.estado_envio] || 0) + 1;
        return acc;
      }, {});
      const netProfit = Logic.round(Logic.totalIncomes(state.incomes) - Logic.totalExpenses(state.expenses));
      elements.kpiStockValue.textContent = Utils.formatCurrency(stockValue, state.settings.moneda);
      elements.kpiAverageMargin.textContent = `${Utils.formatNumber(averageMargin)}%`;
      const statusList = Object.entries(ordersByStatus)
        .map(([status, count]) => `<li>${Utils.capitalise(status)}: ${count}</li>`)
        .join('');
      elements.kpiOrdersStatus.innerHTML = statusList || '<li>Sin pedidos</li>';
      elements.kpiNetProfit.textContent = Utils.formatCurrency(netProfit, state.settings.moneda);

      drawIncomeExpenseChart(state);
      drawTopPartsChart(state);

      const topParts = Logic.collectPartConsumption(state).slice(0, 5);
      const rowsParts = topParts
        .map(item => `
          <tr>
            <td>${item.part.marca} ${item.part.modelo}</td>
            <td>${item.part.tipo}</td>
            <td>${item.cantidad}</td>
          </tr>
        `)
        .join('');
      elements.reportTopParts.innerHTML = topParts.length
        ? `<table><thead><tr><th>Parte</th><th>Tipo</th><th>Consumo</th></tr></thead><tbody>${rowsParts}</tbody></table>`
        : '<p>Sin datos suficientes.</p>';

      const topAssemblies = Logic.collectAssemblySales(state).slice(0, 5);
      const rowsAssemblies = topAssemblies
        .map(item => `
          <tr>
            <td>${item.assembly.nombre}</td>
            <td>${item.cantidad}</td>
            <td>${Utils.formatCurrency(item.total, state.settings.moneda)}</td>
          </tr>
        `)
        .join('');
      elements.reportTopAssemblies.innerHTML = topAssemblies.length
        ? `<table><thead><tr><th>Ensamblaje</th><th>Unidades</th><th>Total</th></tr></thead><tbody>${rowsAssemblies}</tbody></table>`
        : '<p>Sin datos suficientes.</p>';

      uiState.reportsSnapshot = {
        stockValue,
        averageMargin,
        ordersByStatus,
        netProfit
      };
    }

    function renderAll(state) {
      uiState.currentState = state;
      renderTasks(state);
      renderParts(state);
      renderAssemblies(state);
      renderOrders(state);
      renderFinance(state);
      renderReports(state);
      renderSettings(state);
    }

    function extractTaskFormData(formData) {
      return {
        titulo: formData.get('titulo'),
        vencimiento: formData.get('vencimiento'),
        prioridad: formData.get('prioridad'),
        estado: formData.get('estado'),
        tags: Utils.parseTags(formData.get('tags') || '')
      };
    }

    function openTaskModal(task) {
      Modal.open({
        title: task ? 'Editar tarea' : 'Nueva tarea',
        submitLabel: task ? 'Actualizar' : 'Crear',
        render: () => {
          const wrapper = document.createElement('div');
          wrapper.className = 'form-grid';
          wrapper.innerHTML = `
            <div>
              <label for="task-title">Título</label>
              <input id="task-title" name="titulo" required value="${task?.titulo || ''}">
            </div>
            <div>
              <label for="task-date">Vencimiento</label>
              <input id="task-date" name="vencimiento" type="date" value="${task?.vencimiento || ''}">
            </div>
            <div>
              <label for="task-priority">Prioridad</label>
              <select id="task-priority" name="prioridad">
                <option value="baja" ${task?.prioridad === 'baja' ? 'selected' : ''}>Baja</option>
                <option value="media" ${!task || task.prioridad === 'media' ? 'selected' : ''}>Media</option>
                <option value="alta" ${task?.prioridad === 'alta' ? 'selected' : ''}>Alta</option>
              </select>
            </div>
            <div>
              <label for="task-status">Estado</label>
              <select id="task-status" name="estado">
                <option value="pendiente" ${!task || task.estado === 'pendiente' ? 'selected' : ''}>Pendiente</option>
                <option value="en progreso" ${task?.estado === 'en progreso' ? 'selected' : ''}>En progreso</option>
                <option value="completada" ${task?.estado === 'completada' ? 'selected' : ''}>Completada</option>
              </select>
            </div>
            <div>
              <label for="task-tags">Tags (separa por comas)</label>
              <input id="task-tags" name="tags" value="${Utils.joinTags(task?.tags || [])}">
            </div>
          `;
          if (task?.id) {
            const hiddenId = document.createElement('input');
            hiddenId.type = 'hidden';
            hiddenId.name = 'id';
            hiddenId.value = task.id;
            wrapper.appendChild(hiddenId);
          }
          return wrapper;
        },
        onSubmit: (formData, { close }) => {
          const payload = extractTaskFormData(formData);
          const id = formData.get('id');
          if (id) payload.id = id;
          Actions.upsertTask(payload);
          Toast.success(id ? 'Tarea actualizada.' : 'Tarea creada.');
          close();
        }
      });
    }

    function openPartModal(part) {
      Modal.open({
        title: part ? 'Editar parte' : 'Nueva parte',
        submitLabel: part ? 'Actualizar' : 'Crear',
        render: () => {
          const wrapper = document.createElement('div');
          wrapper.className = 'form-grid';
          wrapper.innerHTML = `
            <div>
              <label for="part-type">Tipo</label>
              <select id="part-type" name="tipo" required>
                <option value="">Selecciona</option>
                <option value="barril" ${part?.tipo === 'barril' ? 'selected' : ''}>Barril</option>
                <option value="caña" ${part?.tipo === 'caña' ? 'selected' : ''}>Caña</option>
                <option value="punta" ${part?.tipo === 'punta' ? 'selected' : ''}>Punta</option>
                <option value="ala" ${part?.tipo === 'ala' ? 'selected' : ''}>Ala</option>
                <option value="accesorio" ${part?.tipo === 'accesorio' ? 'selected' : ''}>Accesorio</option>
              </select>
            </div>
            <div>
              <label for="part-brand">Marca</label>
              <input id="part-brand" name="marca" required value="${part?.marca || ''}">
            </div>
            <div>
              <label for="part-model">Modelo</label>
              <input id="part-model" name="modelo" required value="${part?.modelo || ''}">
            </div>
            <div>
              <label for="part-size">Tamaño/Peso</label>
              <input id="part-size" name="tamano_o_peso" value="${part?.tamano_o_peso || ''}">
            </div>
            <div>
              <label for="part-stock">Stock</label>
              <input id="part-stock" name="stock" type="number" min="0" required value="${part?.stock ?? 0}">
            </div>
            <div>
              <label for="part-condition">Estado</label>
              <select id="part-condition" name="estado" required>
                <option value="nuevo" ${part?.estado === 'usado' ? '' : 'selected'}>Nuevo</option>
                <option value="usado" ${part?.estado === 'usado' ? 'selected' : ''}>Usado</option>
              </select>
            </div>
            <div>
              <label for="part-cost">Precio compra</label>
              <input id="part-cost" name="precio_compra" type="number" min="0" step="0.01" required value="${part?.precio_compra ?? 0}">
            </div>
            <div>
              <label for="part-price">PVP sugerido</label>
              <input id="part-price" name="precio_venta_sugerido" type="number" min="0" step="0.01" required value="${part?.precio_venta_sugerido ?? 0}">
            </div>
            <div>
              <label for="part-url">URL de compra</label>
              <input id="part-url" name="url_compra" type="url" value="${part?.url_compra || ''}">
            </div>
            <div>
              <label for="part-image">Imagen (URL o DataURL)</label>
              <input id="part-image" name="imagen" value="${part?.imagen || ''}">
            </div>
            <div>
              <label for="part-notes">Notas</label>
              <textarea id="part-notes" name="notas">${part?.notas || ''}</textarea>
            </div>
          `;
          if (part?.id) {
            const hiddenId = document.createElement('input');
            hiddenId.type = 'hidden';
            hiddenId.name = 'id';
            hiddenId.value = part.id;
            wrapper.appendChild(hiddenId);
          }
          return wrapper;
        },
        onSubmit: (formData, { close }) => {
          const payload = Object.fromEntries(formData.entries());
          Actions.upsertPart(payload);
          Toast.success(payload.id ? 'Parte actualizada.' : 'Parte creada.');
          close();
        }
      });
    }

    function renderAssemblyOptions(parts, type) {
      return parts
        .filter(part => part.tipo === type)
        .map(part => `<option value="${part.id}">${part.marca} ${part.modelo}</option>`)
        .join('');
    }

    function openAssemblyModal(assembly) {
      const state = uiState.currentState;
      Modal.open({
        title: assembly ? 'Editar ensamblaje' : 'Nuevo ensamblaje',
        submitLabel: assembly ? 'Actualizar' : 'Crear',
        render: () => {
          const wrapper = document.createElement('div');
          wrapper.className = 'form-grid';
          const accessories = assembly?.accesorios_ids?.join(', ') || '';
          wrapper.innerHTML = `
            <div>
              <label for="assembly-name">Nombre</label>
              <input id="assembly-name" name="nombre" required value="${assembly?.nombre || ''}">
            </div>
            <div>
              <label for="assembly-barrel">Barril</label>
              <select id="assembly-barrel" name="part_barril" required>
                <option value="">Selecciona</option>
                ${renderAssemblyOptions(state.parts, 'barril')}
              </select>
            </div>
            <div>
              <label for="assembly-shaft">Caña</label>
              <select id="assembly-shaft" name="part_cana" required>
                <option value="">Selecciona</option>
                ${renderAssemblyOptions(state.parts, 'caña')}
              </select>
            </div>
            <div>
              <label for="assembly-tip">Punta</label>
              <select id="assembly-tip" name="part_punta" required>
                <option value="">Selecciona</option>
                ${renderAssemblyOptions(state.parts, 'punta')}
              </select>
            </div>
            <div>
              <label for="assembly-flight">Ala</label>
              <select id="assembly-flight" name="part_ala" required>
                <option value="">Selecciona</option>
                ${renderAssemblyOptions(state.parts, 'ala')}
              </select>
            </div>
            <div>
              <label for="assembly-accessories">Accesorios (IDs separados por coma)</label>
              <input id="assembly-accessories" name="accesorios_ids" value="${accessories}">
            </div>
            <div>
              <label for="assembly-pvp">PVP</label>
              <input id="assembly-pvp" name="pvp" type="number" min="0" step="0.01" placeholder="Vacío para usar regla" value="${assembly?.pvp || ''}">
            </div>
          `;
          if (assembly) {
            wrapper.querySelector('#assembly-barrel').value = assembly.part_barril;
            wrapper.querySelector('#assembly-shaft').value = assembly.part_cana;
            wrapper.querySelector('#assembly-tip').value = assembly.part_punta;
            wrapper.querySelector('#assembly-flight').value = assembly.part_ala;
            const hiddenId = document.createElement('input');
            hiddenId.type = 'hidden';
            hiddenId.name = 'id';
            hiddenId.value = assembly.id;
            wrapper.appendChild(hiddenId);
          }
          return wrapper;
        },
        onSubmit: (formData, { close }) => {
          const payload = Object.fromEntries(formData.entries());
          if (payload.pvp === '') delete payload.pvp;
          Actions.upsertAssembly(payload);
          Toast.success(payload.id ? 'Ensamblaje actualizado.' : 'Ensamblaje creado.');
          close();
        }
      });
    }

    function openStockModal(part, mode) {
      const title = mode === 'in' ? 'Entrada de stock' : 'Salida de stock';
      Modal.open({
        title: `${title} - ${part.marca} ${part.modelo}`,
        submitLabel: 'Aplicar',
        render: () => {
          const wrapper = document.createElement('div');
          wrapper.className = 'form-grid';
          wrapper.innerHTML = `
            <div>
              <label for="stock-quantity">Cantidad</label>
              <input id="stock-quantity" name="cantidad" type="number" min="1" required value="1">
            </div>
            <div>
              <label for="stock-reason">Motivo</label>
              <input id="stock-reason" name="motivo" placeholder="Compra, ajuste, venta...">
            </div>
            <input type="hidden" name="id" value="${part.id}">
          `;
          return wrapper;
        },
        onSubmit: (formData, { close }) => {
          const id = formData.get('id');
          const qty = Utils.toInt(formData.get('cantidad'), 0);
          if (qty <= 0) throw new Error('La cantidad debe ser mayor que cero.');
          const motivo = formData.get('motivo') || title;
          const delta = mode === 'in' ? qty : -qty;
          Actions.adjustPartStock(id, delta, motivo);
          Toast.success('Stock actualizado.');
          close();
        }
      });
    }

    function openOrderModal(order) {
      const state = uiState.currentState;
      Modal.open({
        title: order ? 'Editar pedido' : 'Nuevo pedido',
        submitLabel: order ? 'Actualizar' : 'Crear',
        render: () => {
          const wrapper = document.createElement('div');
          wrapper.className = 'form-grid';
          const assemblyOptions = state.assemblies
            .map(item => `<option value="${item.id}">${item.nombre}</option>`)
            .join('');
          wrapper.innerHTML = `
            <div>
              <label for="order-assembly">Ensamblaje</label>
              <select id="order-assembly" name="assembly_id" required>
                <option value="">Selecciona</option>
                ${assemblyOptions}
              </select>
            </div>
            <div>
              <label for="order-qty">Cantidad</label>
              <input id="order-qty" name="cantidad" type="number" min="1" required value="${order?.cantidad ?? 1}">
            </div>
            <div>
              <label for="order-price">Precio unitario</label>
              <input id="order-price" name="precio_unitario" type="number" min="0" step="0.01" value="${order?.precio_unitario || ''}">
            </div>
            <div>
              <label for="order-date">Fecha</label>
              <input id="order-date" name="fecha" type="date" value="${order?.fecha || new Date().toISOString().slice(0, 10)}">
            </div>
            <div>
              <label for="order-status">Estado envío</label>
              <select id="order-status" name="estado_envio">
                <option value="pendiente" ${!order || order.estado_envio === 'pendiente' ? 'selected' : ''}>Pendiente</option>
                <option value="enviado" ${order?.estado_envio === 'enviado' ? 'selected' : ''}>Enviado</option>
                <option value="entregado" ${order?.estado_envio === 'entregado' ? 'selected' : ''}>Entregado</option>
                <option value="devuelto" ${order?.estado_envio === 'devuelto' ? 'selected' : ''}>Devuelto</option>
              </select>
            </div>
            <div>
              <label for="order-carrier">Transportista</label>
              <input id="order-carrier" name="transportista" value="${order?.transportista || ''}">
            </div>
            <div>
              <label for="order-tracking">Tracking</label>
              <input id="order-tracking" name="tracking" value="${order?.tracking || ''}">
            </div>
            <div>
              <label for="order-client-name">Cliente</label>
              <input id="order-client-name" name="cliente_nombre" value="${order?.cliente?.nombre || ''}">
            </div>
            <div>
              <label for="order-client-email">Email</label>
              <input id="order-client-email" name="cliente_email" type="email" value="${order?.cliente?.email || ''}">
            </div>
            <div>
              <label for="order-client-phone">Teléfono</label>
              <input id="order-client-phone" name="cliente_telefono" value="${order?.cliente?.telefono || ''}">
            </div>
            <div>
              <label for="order-client-address">Dirección</label>
              <textarea id="order-client-address" name="cliente_direccion">${order?.cliente?.direccion || ''}</textarea>
            </div>
            <div>
              <label for="order-notes">Notas</label>
              <textarea id="order-notes" name="notas">${order?.notas || ''}</textarea>
            </div>
            <div>
              <label><input type="checkbox" name="pagado" ${order?.pagado ? 'checked' : ''}> Pagado</label>
            </div>
            <div>
              <label><input type="checkbox" name="autoIncome"> Registrar ingreso automáticamente</label>
            </div>
          `;
          if (order) {
            wrapper.querySelector('#order-assembly').value = order.assembly_id;
            const hiddenId = document.createElement('input');
            hiddenId.type = 'hidden';
            hiddenId.name = 'id';
            hiddenId.value = order.id;
            wrapper.appendChild(hiddenId);
          }
          return wrapper;
        },
        onSubmit: (formData, { close }) => {
          const payload = {
            id: formData.get('id') || undefined,
            assembly_id: formData.get('assembly_id'),
            cantidad: formData.get('cantidad'),
            precio_unitario: formData.get('precio_unitario'),
            fecha: formData.get('fecha'),
            estado_envio: formData.get('estado_envio'),
            transportista: formData.get('transportista'),
            tracking: formData.get('tracking'),
            notas: formData.get('notas'),
            cliente: {
              nombre: formData.get('cliente_nombre'),
              email: formData.get('cliente_email'),
              telefono: formData.get('cliente_telefono'),
              direccion: formData.get('cliente_direccion')
            },
            pagado: formData.get('pagado') === 'on',
            autoIncome: formData.get('autoIncome') === 'on'
          };
          Actions.upsertOrder(payload);
          Toast.success(payload.id ? 'Pedido actualizado.' : 'Pedido creado.');
          close();
        }
      });
    }

    function openFinanceModal(type, entry) {
      const isExpense = type === 'expense';
      Modal.open({
        title: entry ? `Editar ${isExpense ? 'gasto' : 'ingreso'}` : `Nuevo ${isExpense ? 'gasto' : 'ingreso'}`,
        submitLabel: entry ? 'Actualizar' : 'Guardar',
        render: () => {
          const wrapper = document.createElement('div');
          wrapper.className = 'form-grid';
          wrapper.innerHTML = `
            <div>
              <label for="mov-date">Fecha</label>
              <input id="mov-date" name="fecha" type="date" value="${entry?.fecha || new Date().toISOString().slice(0, 10)}">
            </div>
            <div>
              <label for="mov-concept">Concepto</label>
              <input id="mov-concept" name="concepto" required value="${entry?.concepto || ''}">
            </div>
            <div>
              <label for="mov-amount">Monto</label>
              <input id="mov-amount" name="monto" type="number" min="0" step="0.01" required value="${entry?.monto ?? 0}">
            </div>
            <div>
              <label for="mov-reference">${isExpense ? 'Categoría' : 'Referencia'}</label>
              <input id="mov-reference" name="referencia" value="${entry?.categoria || entry?.referencia || ''}">
            </div>
          `;
          if (entry?.id) {
            const hiddenId = document.createElement('input');
            hiddenId.type = 'hidden';
            hiddenId.name = 'id';
            hiddenId.value = entry.id;
            wrapper.appendChild(hiddenId);
          }
          return wrapper;
        },
        onSubmit: (formData, { close }) => {
          const payload = Object.fromEntries(formData.entries());
          if (isExpense) {
            payload.categoria = payload.referencia;
            delete payload.referencia;
            Actions.upsertExpense(payload);
            Toast.success(payload.id ? 'Gasto actualizado.' : 'Gasto registrado.');
          } else {
            Actions.upsertIncome(payload);
            Toast.success(payload.id ? 'Ingreso actualizado.' : 'Ingreso registrado.');
          }
          close();
        }
      });
    }

    function renderPackingList() {
      if (uiState.selectedOrders.size === 0) {
        Toast.info('Selecciona al menos un pedido.');
        return;
      }
      const state = uiState.currentState;
      const orders = state.orders.filter(order => uiState.selectedOrders.has(order.id));
      const html = orders
        .map(order => {
          const assembly = state.assemblies.find(item => item.id === order.assembly_id);
          const total = Logic.round(order.precio_unitario * order.cantidad);
          return `
            <article>
              <h3>${order.id} - ${assembly?.nombre || 'Ensamblaje'}</h3>
              <p><strong>Cliente:</strong> ${order.cliente?.nombre || ''}</p>
              <p><strong>Dirección:</strong> ${order.cliente?.direccion || ''}</p>
              <p><strong>Cantidad:</strong> ${order.cantidad}</p>
              <p><strong>Total:</strong> ${Utils.formatCurrency(total, state.settings.moneda)}</p>
              <p><strong>Transportista:</strong> ${order.transportista || ''} (${order.tracking || 'Sin tracking'})</p>
            </article>
          `;
        })
        .join('<hr>');
      elements.printArea.innerHTML = `<h2>Albaranes</h2>${html}`;
      elements.printArea.scrollIntoView({ behavior: 'smooth' });
    }

    function renderPickingList() {
      if (uiState.selectedOrders.size === 0) {
        Toast.info('Selecciona al menos un pedido.');
        return;
      }
      const state = uiState.currentState;
      const orders = state.orders.filter(order => uiState.selectedOrders.has(order.id));
      const partsMap = new Map();
      orders.forEach(order => {
        const assembly = state.assemblies.find(item => item.id === order.assembly_id);
        const parts = Logic.resolveAssemblyParts(assembly, state);
        parts.forEach(part => {
          const current = partsMap.get(part.id) || { part, cantidad: 0 };
          current.cantidad += order.cantidad;
          partsMap.set(part.id, current);
        });
      });
      const rows = Array.from(partsMap.values())
        .map(item => `
          <tr>
            <td>${item.part.marca} ${item.part.modelo}</td>
            <td>${item.part.tipo}</td>
            <td>${item.cantidad}</td>
          </tr>
        `)
        .join('');
      elements.printArea.innerHTML = `
        <h2>Lista de picking</h2>
        <table>
          <thead>
            <tr><th>Parte</th><th>Tipo</th><th>Cantidad</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      `;
      elements.printArea.scrollIntoView({ behavior: 'smooth' });
    }

    function handleActionClick(event) {
      const actionTarget = event.target.closest('[data-action]');
      if (!actionTarget) return;
      const action = actionTarget.getAttribute('data-action');
      const id = actionTarget.getAttribute('data-id');
      const state = uiState.currentState;
      try {
        switch (action) {
          case 'create-task':
            openTaskModal();
            break;
          case 'task-edit':
            openTaskModal(state.tasks.find(item => item.id === id));
            break;
          case 'task-duplicate':
            Actions.duplicateTask(id);
            Toast.success('Tarea duplicada.');
            break;
          case 'task-delete':
            if (confirm('¿Eliminar la tarea seleccionada?')) {
              Actions.deleteTask(id);
              Toast.success('Tarea eliminada.');
            }
            break;
          case 'task-complete':
            Actions.toggleTaskState(id);
            Toast.success('Estado actualizado.');
            break;
          case 'create-part':
            openPartModal();
            break;
          case 'part-edit':
            openPartModal(state.parts.find(item => item.id === id));
            break;
          case 'part-duplicate':
            Actions.duplicatePart(id);
            Toast.success('Parte duplicada.');
            break;
          case 'part-delete':
            if (confirm('Eliminar parte? Esta acción no se puede deshacer.')) {
              Actions.deletePart(id);
              Toast.success('Parte eliminada.');
            }
            break;
          case 'part-stock-in':
            openStockModal(state.parts.find(item => item.id === id), 'in');
            break;
          case 'part-stock-out':
            openStockModal(state.parts.find(item => item.id === id), 'out');
            break;
          case 'part-open-url': {
            const url = actionTarget.getAttribute('data-url');
            if (url) {
              window.open(Utils.ensureHttps(url), '_blank');
            } else {
              Toast.info('No hay URL definida.');
            }
            break;
          }
          case 'create-assembly':
            openAssemblyModal();
            break;
          case 'assembly-edit':
            openAssemblyModal(state.assemblies.find(item => item.id === id));
            break;
          case 'assembly-duplicate':
            Actions.duplicateAssembly(id);
            Toast.success('Ensamblaje duplicado.');
            break;
          case 'assembly-delete':
            if (confirm('¿Eliminar ensamblaje?')) {
              Actions.deleteAssembly(id);
              Toast.success('Ensamblaje eliminado.');
            }
            break;
          case 'create-order':
            openOrderModal();
            break;
          case 'order-edit':
            openOrderModal(state.orders.find(item => item.id === id));
            break;
          case 'order-delete':
            if (confirm('¿Eliminar pedido? Esto ajustará stock automáticamente.')) {
              Actions.deleteOrder(id);
              Toast.success('Pedido eliminado y stock ajustado.');
            }
            break;
          case 'order-status': {
            const status = actionTarget.getAttribute('data-status');
            Actions.updateOrderStatus(id, status);
            Toast.success('Estado de envío actualizado.');
            break;
          }
          case 'order-paid':
            Actions.toggleOrderPaid(id);
            Toast.success('Estado de pago actualizado.');
            break;
          case 'order-select':
            if (actionTarget.checked) {
              uiState.selectedOrders.add(id);
            } else {
              uiState.selectedOrders.delete(id);
            }
            break;
          case 'print-packing':
            renderPackingList();
            break;
          case 'generate-picking':
            renderPickingList();
            break;
          case 'create-expense':
            openFinanceModal('expense');
            break;
          case 'create-income':
            openFinanceModal('income');
            break;
          case 'expense-edit':
            openFinanceModal('expense', state.expenses.find(item => item.id === id));
            break;
          case 'expense-delete':
            if (confirm('¿Eliminar gasto seleccionado?')) {
              Actions.deleteExpense(id);
              Toast.success('Gasto eliminado.');
            }
            break;
          case 'income-edit':
            openFinanceModal('income', state.incomes.find(item => item.id === id));
            break;
          case 'income-delete':
            if (confirm('¿Eliminar ingreso seleccionado?')) {
              Actions.deleteIncome(id);
              Toast.success('Ingreso eliminado.');
            }
            break;
          case 'export-reports-csv':
            IO.exportReportsCsv(uiState.reportsSnapshot);
            break;
          case 'export-json':
            IO.exportJson(Store.exportState());
            break;
          case 'export-csv':
            IO.exportCsv(Store.exportState());
            break;
          case 'load-demo':
            if (confirm('Esto reemplazará tus datos actuales. ¿Continuar?')) {
              Store.replaceState(DEFAULT_STATE);
              Toast.success('Datos demo cargados.');
            }
            break;
          case 'reset-app':
            if (confirm('Se borrarán todos los datos.')) {
              if (confirm('Confirmación final: ¿Borrar datos?')) {
                Store.reset();
                Toast.success('Aplicación restablecida.');
              }
            }
            break;
          default:
            break;
        }
      } catch (error) {
        Toast.error(error.message || 'Operación no disponible.');
      }
    }

    function handlePaginationClick(event) {
      const button = event.target.closest('button[data-pagination]');
      if (!button) return;
      const view = button.getAttribute('data-pagination');
      const page = Number(button.getAttribute('data-page'));
      if (!Number.isFinite(page)) return;
      if (page < 1) return;
      uiState.pagination[view] = page;
      renderAll(uiState.currentState);
    }

    function handleSort(event) {
      const handler = event.target.closest('.sort-trigger');
      if (!handler) return;
      const view = handler.getAttribute('data-view');
      const key = handler.getAttribute('data-key');
      const sort = uiState.sort[view];
      if (sort && sort.key === key) {
        sort.direction = sort.direction === 'asc' ? 'desc' : 'asc';
      } else {
        uiState.sort[view] = { key, direction: 'asc' };
      }
      renderAll(uiState.currentState);
    }

    function handleTabChange(event) {
      const target = event.target;
      if (!target.classList.contains('tab')) return;
      elements.tabs.forEach(tab => tab.classList.remove('active'));
      target.classList.add('active');
      const viewId = target.getAttribute('aria-controls');
      elements.views.forEach(view => {
        if (view.id === viewId) {
          view.hidden = false;
          view.classList.add('active');
        } else {
          view.hidden = true;
          view.classList.remove('active');
        }
      });
    }

    function handleGlobalSearch(event) {
      uiState.globalSearch = event.target.value.trim();
      resetPagination();
      renderAll(uiState.currentState);
    }

    function handleFilters(form, callback) {
      form.addEventListener('input', () => {
        callback(new FormData(form));
      });
      form.addEventListener('change', () => {
        callback(new FormData(form));
      });
    }

    function handleThemeToggle() {
      const body = document.body;
      const isDark = body.getAttribute('data-theme') === 'dark';
      if (isDark) {
        body.removeAttribute('data-theme');
        elements.themeToggle.textContent = 'Modo oscuro';
        Toast.info('Modo claro activado.');
      } else {
        body.setAttribute('data-theme', 'dark');
        elements.themeToggle.textContent = 'Modo claro';
        Toast.info('Modo oscuro activado.');
      }
    }

    function attachEvents() {
      document.querySelector('.tabs').addEventListener('click', handleTabChange);
      elements.globalSearch.addEventListener('input', Utils.debounce(handleGlobalSearch, 150));
      elements.themeToggle.addEventListener('click', handleThemeToggle);
      elements.exportJson.addEventListener('click', () => IO.exportJson(Store.exportState()));
      elements.exportCsv.addEventListener('click', () => IO.exportCsv(Store.exportState()));
      elements.loadDemo.addEventListener('click', () => {
        if (confirm('Esto reemplazará tus datos actuales. ¿Continuar?')) {
          Store.replaceState(DEFAULT_STATE);
          Toast.success('Datos demo cargados.');
        }
      });
      elements.reset.addEventListener('click', () => {
        if (confirm('Se borrarán todos los datos.')) {
          if (confirm('Confirmación final: ¿Borrar datos?')) {
            Store.reset();
            Toast.success('Aplicación restablecida.');
          }
        }
      });
      elements.importJson.addEventListener('click', () => elements.fileInput.click());
      elements.fileInput.addEventListener('change', async event => {
        const file = event.target.files?.[0];
        if (!file) return;
        try {
          const data = await IO.importJson(file);
          const replace = confirm('Aceptar para sustituir todos los datos, Cancelar para fusionar.');
          Store.importState(data, { replace });
          Toast.success(replace ? 'Datos importados (reemplazo).' : 'Datos importados (fusión).');
        } catch (error) {
          Toast.error(error.message);
        } finally {
          event.target.value = '';
        }
      });
      handleFilters(elements.tasksFilters, formData => {
        uiState.filters.tasks.estado = formData.get('estado') || '';
        uiState.filters.tasks.prioridad = formData.get('prioridad') || '';
        uiState.filters.tasks.tag = formData.get('tag') || '';
        const order = formData.get('orden');
        if (order === 'prioridad') {
          uiState.sort.tasks = { key: 'prioridad', direction: 'desc' };
        } else {
          uiState.sort.tasks = { key: 'vencimiento', direction: 'asc' };
        }
        renderAll(uiState.currentState);
      });
      handleFilters(elements.partsFilters, formData => {
        uiState.filters.parts.tipo = formData.get('tipo') || '';
        uiState.filters.parts.estado = formData.get('estado') || '';
        uiState.filters.parts.search = formData.get('search') || '';
        renderAll(uiState.currentState);
      });
      handleFilters(elements.ordersFilters, formData => {
        uiState.filters.orders.estado = formData.get('estado') || '';
        uiState.filters.orders.search = formData.get('search') || '';
        renderAll(uiState.currentState);
      });
      handleFilters(elements.financeFilters, formData => {
        uiState.filters.finance.tipo = formData.get('tipo') || 'incomes';
        uiState.filters.finance.categoria = formData.get('categoria') || '';
        uiState.filters.finance.desde = formData.get('desde') || '';
        uiState.filters.finance.hasta = formData.get('hasta') || '';
        renderAll(uiState.currentState);
      });
      elements.tasksTable.addEventListener('click', handleActionClick);
      elements.partsTable.addEventListener('click', handleActionClick);
      elements.assembliesTable.addEventListener('click', handleActionClick);
      elements.ordersTable.addEventListener('click', handleActionClick);
      elements.financeTable.addEventListener('click', handleActionClick);
      document.querySelector('.orders-actions').addEventListener('click', handleActionClick);
      document.body.addEventListener('click', handleSort);
      elements.tasksPagination.addEventListener('click', handlePaginationClick);
      elements.partsPagination.addEventListener('click', handlePaginationClick);
      elements.assembliesPagination.addEventListener('click', handlePaginationClick);
      elements.ordersPagination.addEventListener('click', handlePaginationClick);
      elements.financePagination.addEventListener('click', handlePaginationClick);
      document.querySelector('main').addEventListener('click', handleActionClick);
      elements.settingsForm.addEventListener('submit', event => {
        event.preventDefault();
        const formData = new FormData(elements.settingsForm);
        try {
          Actions.updateSettings(Object.fromEntries(formData.entries()));
          Toast.success('Ajustes actualizados.');
        } catch (error) {
          Toast.error(error.message);
        }
      });
    }

    function init() {
      attachEvents();
      Store.subscribe(snapshot => {
        renderAll(snapshot);
      });
    }

    return { init };
  })();

  const App = (() => {
    function init() {
      Store.init();
      UI.init();
    }
    return { init };
  })();

  document.addEventListener('DOMContentLoaded', App.init);
})();

