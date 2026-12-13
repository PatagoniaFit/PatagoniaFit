import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'

function Inventario() {
  const hoy = new Date().toISOString().split('T')[0]
  const mesActual = hoy.slice(0, 7)

  const [seccion, setSeccion] = useState('productos')
  const [productos, setProductos] = useState([])
  const [compras, setCompras] = useState([])
  const [ventas, setVentas] = useState([])
  const [ventasDetalle, setVentasDetalle] = useState([])
  const [tratamientos, setTratamientos] = useState([])
  const [gastos, setGastos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [periodo, setPeriodo] = useState(mesActual)

  // Formulario de productos
  const [nombre, setNombre] = useState('')
  const [categoria, setCategoria] = useState('')
  const [proveedor, setProveedor] = useState('')
  const [costo, setCosto] = useState('')
  const [precio, setPrecio] = useState('')
  const [stockInicial, setStockInicial] = useState('0')
  const [stockMinimo, setStockMinimo] = useState('0')

  // Reposición
  const [productoReposicion, setProductoReposicion] = useState('')
  const [cantidadReposicion, setCantidadReposicion] = useState('')
  const [costoReposicion, setCostoReposicion] = useState('')
  const [fechaReposicion, setFechaReposicion] = useState(hoy)
  const [medioReposicion, setMedioReposicion] = useState('Efectivo')

  // Ventas
  const [productoVenta, setProductoVenta] = useState('')
  const [cantidadVenta, setCantidadVenta] = useState('')
  const [precioVenta, setPrecioVenta] = useState('')
  const [fechaVenta, setFechaVenta] = useState(hoy)
  const [medioVenta, setMedioVenta] = useState('Efectivo')

  // Tratamientos
  const [nombreTratamiento, setNombreTratamiento] = useState('')
  const [precioTratamiento, setPrecioTratamiento] = useState('')
  const [comisionTratamiento, setComisionTratamiento] = useState('')
  const [fechaTratamiento, setFechaTratamiento] = useState(hoy)
  const [medioTratamiento, setMedioTratamiento] = useState('Efectivo')

  // Gastos
  const [descripcionGasto, setDescripcionGasto] = useState('')
  const [montoGasto, setMontoGasto] = useState('')
  const [fechaGasto, setFechaGasto] = useState(hoy)
  const [medioGasto, setMedioGasto] = useState('Efectivo')

  const dinero = valor =>
    '$' + Number(valor || 0).toLocaleString('es-CL')

  useEffect(() => {
    cargarInventario()
  }, [])

  async function cargarInventario() {
    setCargando(true)

    const [p, c, v, d, t, g] = await Promise.all([
      supabase.from('productos').select('*').order('nombre'),
      supabase.from('compras_productos').select('*').order('fecha', { ascending: false }),
      supabase.from('ventas_productos').select('*').order('fecha', { ascending: false }),
      supabase.from('detalle_ventas_productos').select('*'),
      supabase.from('tratamientos_faciales').select('*').order('fecha', { ascending: false }),
      supabase.from('gastos_caja_productos').select('*').order('fecha', { ascending: false })
    ])

    const error = p.error || c.error || v.error || d.error || t.error || g.error

    if (error) {
      console.error(error)
      alert('Error al cargar inventario: ' + error.message)
    } else {
      setProductos(p.data || [])
      setCompras(c.data || [])
      setVentas(v.data || [])
      setVentasDetalle(d.data || [])
      setTratamientos(t.data || [])
      setGastos(g.data || [])
    }

    setCargando(false)
  }

  // Resumen histórico
  const totalVentas = ventas.reduce((s, v) => s + Number(v.total || 0), 0)
  const totalTratamientos = tratamientos.reduce((s, t) => s + Number(t.precio_cobrado || 0), 0)
  const totalComisiones = tratamientos.reduce((s, t) => s + Number(t.comision || 0), 0)
  const totalCompras = compras.reduce((s, c) => s + Number(c.total || 0), 0)
  const totalGastos = gastos.reduce((s, g) => s + Number(g.monto || 0), 0)

  const saldoCaja = totalVentas + totalTratamientos - totalCompras - totalGastos - totalComisiones

  const valorCompra = productos.reduce(
    (s, p) => s + Number(p.stock || 0) * Number(p.costo_compra || 0), 0
  )

  const valorVenta = productos.reduce(
    (s, p) => s + Number(p.stock || 0) * Number(p.precio_venta || 0), 0
  )

  // Información del cierre mensual
  const ventasMes = ventas.filter(v => String(v.fecha || '').startsWith(periodo))
  const tratamientosMes = tratamientos.filter(t => String(t.fecha || '').startsWith(periodo))
  const comprasMes = compras.filter(c => String(c.fecha || '').startsWith(periodo))
  const gastosMes = gastos.filter(g => String(g.fecha || '').startsWith(periodo))

  const ingresoVentasMes = ventasMes.reduce((s, v) => s + Number(v.total || 0), 0)
  const ingresoTratamientosMes = tratamientosMes.reduce((s, t) => s + Number(t.precio_cobrado || 0), 0)
  const comisionesMes = tratamientosMes.reduce((s, t) => s + Number(t.comision || 0), 0)
  const comprasTotalMes = comprasMes.reduce((s, c) => s + Number(c.total || 0), 0)
  const gastosTotalMes = gastosMes.reduce((s, g) => s + Number(g.monto || 0), 0)

  const saldoMes = ingresoVentasMes + ingresoTratamientosMes -
    comisionesMes - comprasTotalMes - gastosTotalMes

  // Registrar producto
  async function registrarProducto(e) {
    e.preventDefault()

    const cantidad = Number(stockInicial)
    const costoUnitario = Number(costo)
    const precioUnitario = Number(precio)
    const minimo = Number(stockMinimo)

    if (
      !nombre.trim() ||
      !Number.isFinite(costoUnitario) || costoUnitario < 0 ||
      !Number.isFinite(precioUnitario) || precioUnitario < 0 ||
      !Number.isInteger(cantidad) || cantidad < 0 ||
      !Number.isInteger(minimo) || minimo < 0
    ) {
      alert('Revisa los datos del producto.')
      return
    }

    const { data: producto, error } = await supabase
      .from('productos')
      .insert({
        nombre: nombre.trim(),
        categoria,
        proveedor,
        fecha_compra: hoy,
        costo_compra: costoUnitario,
        precio_venta: precioUnitario,
        stock: cantidad,
        stock_minimo: minimo
      })
      .select()
      .single()

    if (error) {
      alert('Error al registrar producto: ' + error.message)
      return
    }

    if (cantidad > 0) {
      const total = cantidad * costoUnitario

      const { data: compra, error: errorCompra } = await supabase
        .from('compras_productos')
        .insert({
          fecha: hoy,
          proveedor,
          medio_pago: 'Efectivo',
          total,
          observacion: 'Stock inicial de ' + nombre
        })
        .select()
        .single()

      if (errorCompra) {
        alert('Producto creado, pero no se pudo registrar la compra inicial: ' + errorCompra.message)
        await cargarInventario()
        return
      }

      const { error: errorDetalle } = await supabase
        .from('detalle_compras_productos')
        .insert({
          compra_id: compra.id,
          producto_id: producto.id,
          producto_nombre: producto.nombre,
          cantidad,
          costo_unitario: costoUnitario,
          subtotal: total
        })

      if (errorDetalle) {
        alert('Producto y compra creados, pero falló el detalle: ' + errorDetalle.message)
        await cargarInventario()
        return
      }
    }

    setNombre('')
    setCategoria('')
    setProveedor('')
    setCosto('')
    setPrecio('')
    setStockInicial('0')
    setStockMinimo('0')

    await cargarInventario()
    alert('Producto registrado correctamente.')
  }

  // Reposición de stock
  async function registrarReposicion(e) {
    e.preventDefault()

    const producto = productos.find(p => String(p.id) === String(productoReposicion))
    const cantidad = Number(cantidadReposicion)
    const costoUnitario = Number(costoReposicion)

    if (!producto || !Number.isInteger(cantidad) || cantidad <= 0 ||
      !Number.isFinite(costoUnitario) || costoUnitario < 0) {
      alert('Selecciona un producto e ingresa cantidad y costo válidos.')
      return
    }

    const total = cantidad * costoUnitario

    const { data: compra, error } = await supabase
      .from('compras_productos')
      .insert({
        fecha: fechaReposicion,
        proveedor: producto.proveedor || '',
        medio_pago: medioReposicion,
        total,
        observacion: 'Reposición de ' + producto.nombre
      })
      .select()
      .single()

    if (error) {
      alert('Error al registrar compra: ' + error.message)
      return
    }

    const { error: detalleError } = await supabase
      .from('detalle_compras_productos')
      .insert({
        compra_id: compra.id,
        producto_id: producto.id,
        producto_nombre: producto.nombre,
        cantidad,
        costo_unitario: costoUnitario,
        subtotal: total
      })

    if (detalleError) {
      alert('Compra creada, pero falló el detalle: ' + detalleError.message)
      await cargarInventario()
      return
    }

    const nuevoStock = Number(producto.stock) + cantidad
    const nuevoCosto = nuevoStock > 0
      ? ((Number(producto.stock) * Number(producto.costo_compra)) + total) / nuevoStock
      : costoUnitario

    const { error: stockError } = await supabase
      .from('productos')
      .update({ stock: nuevoStock, costo_compra: nuevoCosto })
      .eq('id', producto.id)

    if (stockError) {
      alert('Compra guardada, pero no se pudo actualizar el stock: ' + stockError.message)
      await cargarInventario()
      return
    }

    setProductoReposicion('')
    setCantidadReposicion('')
    setCostoReposicion('')
    await cargarInventario()
    alert('Reposición registrada y stock actualizado.')
  }

  // Editar producto
  async function editarProducto(p) {
    const nuevoNombre = window.prompt('Nombre del producto:', p.nombre)
    if (nuevoNombre === null) return

    const nuevoCosto = window.prompt('Costo unitario:', p.costo_compra)
    if (nuevoCosto === null) return

    const nuevoPrecio = window.prompt('Precio de venta:', p.precio_venta)
    if (nuevoPrecio === null) return

    const nuevoMinimo = window.prompt('Stock mínimo:', p.stock_minimo)
    if (nuevoMinimo === null) return

    if (!nuevoNombre.trim() ||
      !Number.isFinite(Number(nuevoCosto)) || Number(nuevoCosto) < 0 ||
      !Number.isFinite(Number(nuevoPrecio)) || Number(nuevoPrecio) < 0 ||
      !Number.isInteger(Number(nuevoMinimo)) || Number(nuevoMinimo) < 0) {
      alert('Los datos ingresados no son válidos.')
      return
    }

    const { error } = await supabase.from('productos').update({
      nombre: nuevoNombre.trim(),
      costo_compra: Number(nuevoCosto),
      precio_venta: Number(nuevoPrecio),
      stock_minimo: Number(nuevoMinimo)
    }).eq('id', p.id)

    if (error) {
      alert('Error al editar producto: ' + error.message)
      return
    }

    await cargarInventario()
    alert('Producto actualizado.')
  }

  // Eliminar producto y su historial asociado.
  // Conserva los registros de otros productos que compartan una compra o venta.
  async function eliminarProducto(p) {
    if (!window.confirm(
      '¿Eliminar ' + p.nombre + ' y su historial de compras, ventas y movimientos? Esta acción no se puede deshacer.'
    )) return

    const { data: detallesCompra, error: errorCompras } = await supabase
      .from('detalle_compras_productos')
      .select('*')
      .eq('producto_id', p.id)

    if (errorCompras) {
      alert('No se pudo consultar el historial de compras: ' + errorCompras.message)
      return
    }

    const { data: detallesVenta, error: errorVentas } = await supabase
      .from('detalle_ventas_productos')
      .select('*')
      .eq('producto_id', p.id)

    if (errorVentas) {
      alert('No se pudo consultar el historial de ventas: ' + errorVentas.message)
      return
    }

    // Procesar compras relacionadas
    const comprasIds = [...new Set((detallesCompra || []).map(d => d.compra_id).filter(Boolean))]

    for (const compraId of comprasIds) {
      const { data: todos, error: consultaError } = await supabase
        .from('detalle_compras_productos')
        .select('*')
        .eq('compra_id', compraId)

      if (consultaError) {
        alert('Error al revisar compra: ' + consultaError.message)
        return
      }

      const restantes = (todos || []).filter(d => d.producto_id !== p.id)

      const { error: borrarError } = await supabase
        .from('detalle_compras_productos')
        .delete()
        .eq('compra_id', compraId)
        .eq('producto_id', p.id)

      if (borrarError) {
        alert('No se pudo quitar el detalle de compra: ' + borrarError.message)
        return
      }

      if (restantes.length === 0) {
        const { error } = await supabase.from('compras_productos').delete().eq('id', compraId)
        if (error) {
          alert('No se pudo eliminar la compra: ' + error.message)
          return
        }
      } else {
        const nuevoTotal = restantes.reduce((s, d) => s + Number(d.subtotal || 0), 0)
        const { error } = await supabase
          .from('compras_productos')
          .update({ total: nuevoTotal })
          .eq('id', compraId)

        if (error) {
          alert('No se pudo actualizar el total de compra: ' + error.message)
          return
        }
      }
    }

    // Procesar ventas relacionadas
    const ventasIds = [...new Set((detallesVenta || []).map(d => d.venta_id).filter(Boolean))]

    for (const ventaId of ventasIds) {
      const { data: todos, error: consultaError } = await supabase
        .from('detalle_ventas_productos')
        .select('*')
        .eq('venta_id', ventaId)

      if (consultaError) {
        alert('Error al revisar venta: ' + consultaError.message)
        return
      }

      const restantes = (todos || []).filter(d => d.producto_id !== p.id)

      const { error: borrarError } = await supabase
        .from('detalle_ventas_productos')
        .delete()
        .eq('venta_id', ventaId)
        .eq('producto_id', p.id)

      if (borrarError) {
        alert('No se pudo quitar el detalle de venta: ' + borrarError.message)
        return
      }

      if (restantes.length === 0) {
        const { error } = await supabase.from('ventas_productos').delete().eq('id', ventaId)
        if (error) {
          alert('No se pudo eliminar la venta: ' + error.message)
          return
        }
      } else {
        const nuevoTotal = restantes.reduce((s, d) => s + Number(d.subtotal || 0), 0)
        const nuevoCosto = restantes.reduce(
          (s, d) => s + Number(d.cantidad || 0) * Number(d.costo_unitario || 0), 0
        )

        const { error } = await supabase
          .from('ventas_productos')
          .update({ total: nuevoTotal, costo_total: nuevoCosto })
          .eq('id', ventaId)

        if (error) {
          alert('No se pudo actualizar el total de venta: ' + error.message)
          return
        }
      }
    }

    const { error: movimientosError } = await supabase
      .from('movimientos_inventario')
      .delete()
      .eq('producto_id', p.id)

    if (movimientosError) {
      alert('No se pudieron eliminar los movimientos: ' + movimientosError.message)
      return
    }

    const { error: productoError } = await supabase
      .from('productos')
      .delete()
      .eq('id', p.id)

    if (productoError) {
      alert('No se pudo eliminar el producto: ' + productoError.message)
      return
    }

    await cargarInventario()
    alert('Producto e historial asociado eliminados correctamente.')
  }

  // Registrar venta
  async function registrarVenta(e) {
    e.preventDefault()

    const producto = productos.find(p => String(p.id) === String(productoVenta))
    const cantidad = Number(cantidadVenta)
    const precioUnitario = Number(precioVenta)

    if (!producto || !Number.isInteger(cantidad) || cantidad <= 0 ||
      !Number.isFinite(precioUnitario) || precioUnitario < 0) {
      alert('Revisa el producto, la cantidad y el precio.')
      return
    }

    if (cantidad > Number(producto.stock)) {
      alert('Stock insuficiente. Disponible: ' + producto.stock)
      return
    }

    const total = cantidad * precioUnitario
    const costoTotal = cantidad * Number(producto.costo_compra)

    const { data: venta, error } = await supabase
      .from('ventas_productos')
      .insert({
        fecha: fechaVenta,
        medio_pago: medioVenta,
        total,
        costo_total: costoTotal,
        observacion: producto.nombre
      })
      .select()
      .single()

    if (error) {
      alert('Error al registrar venta: ' + error.message)
      return
    }

    const { error: detalleError } = await supabase
      .from('detalle_ventas_productos')
      .insert({
        venta_id: venta.id,
        producto_id: producto.id,
        producto_nombre: producto.nombre,
        cantidad,
        precio_unitario: precioUnitario,
        costo_unitario: Number(producto.costo_compra),
        subtotal: total
      })

    if (detalleError) {
      alert('Venta creada, pero falló su detalle: ' + detalleError.message)
      await cargarInventario()
      return
    }

    const { error: stockError } = await supabase
      .from('productos')
      .update({ stock: Number(producto.stock) - cantidad })
      .eq('id', producto.id)

    if (stockError) {
      alert('Venta guardada, pero no se pudo descontar el stock: ' + stockError.message)
      await cargarInventario()
      return
    }

    setProductoVenta('')
    setCantidadVenta('')
    setPrecioVenta('')
    await cargarInventario()
    alert('Venta registrada y stock descontado.')
  }

  // Eliminar venta y devolver unidades al stock
  async function eliminarVenta(v) {
    if (!window.confirm('¿Eliminar esta venta? Se devolverán las unidades al inventario.')) return

    const detalles = ventasDetalle.filter(d => d.venta_id === v.id)

    for (const d of detalles) {
      if (!d.producto_id) continue

      const producto = productos.find(p => p.id === d.producto_id)
      if (!producto) continue

      const { error } = await supabase.from('productos')
        .update({ stock: Number(producto.stock) + Number(d.cantidad) })
        .eq('id', producto.id)

      if (error) {
        alert('No se pudo restaurar el stock: ' + error.message)
        await cargarInventario()
        return
      }
    }

    const { error: detalleError } = await supabase
      .from('detalle_ventas_productos').delete().eq('venta_id', v.id)

    if (detalleError) {
      alert('No se pudo eliminar el detalle: ' + detalleError.message)
      await cargarInventario()
      return
    }

    const { error } = await supabase.from('ventas_productos').delete().eq('id', v.id)

    if (error) {
      alert('Error al eliminar venta: ' + error.message)
      await cargarInventario()
      return
    }

    await cargarInventario()
    alert('Venta eliminada y stock restaurado.')
  }

  // Registrar tratamiento facial
  async function registrarTratamiento(e) {
    e.preventDefault()

    const precioNum = Number(precioTratamiento)
    const comisionNum = Number(comisionTratamiento)

    if (!nombreTratamiento.trim() ||
      !Number.isFinite(precioNum) || precioNum < 0 ||
      !Number.isFinite(comisionNum) || comisionNum < 0 ||
      comisionNum > precioNum) {
      alert('Revisa el nombre, el precio y la comisión.')
      return
    }

    const { error } = await supabase.from('tratamientos_faciales').insert({
      fecha: fechaTratamiento,
      tratamiento: nombreTratamiento.trim(),
      precio_cobrado: precioNum,
      comision: comisionNum,
      medio_pago: medioTratamiento
    })

    if (error) {
      alert('Error al registrar tratamiento: ' + error.message)
      return
    }

    setNombreTratamiento('')
    setPrecioTratamiento('')
    setComisionTratamiento('')
    await cargarInventario()
    alert('Tratamiento registrado correctamente.')
  }

  async function editarTratamiento(t) {
    const nombreNuevo = window.prompt('Nombre del tratamiento:', t.tratamiento)
    if (nombreNuevo === null) return

    const precioNuevo = window.prompt('Precio cobrado:', t.precio_cobrado)
    if (precioNuevo === null) return

    const comisionNueva = window.prompt('Comisión:', t.comision)
    if (comisionNueva === null) return

    const fechaNueva = window.prompt('Fecha (AAAA-MM-DD):', t.fecha)
    if (fechaNueva === null) return

    const medioNuevo = window.prompt('Medio de pago (Efectivo o Transferencia):', t.medio_pago)
    if (medioNuevo === null) return

    if (!nombreNuevo.trim() ||
      !Number.isFinite(Number(precioNuevo)) || Number(precioNuevo) < 0 ||
      !Number.isFinite(Number(comisionNueva)) || Number(comisionNueva) < 0 ||
      Number(comisionNueva) > Number(precioNuevo) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(fechaNueva) ||
      !['Efectivo', 'Transferencia'].includes(medioNuevo)) {
      alert('Los valores ingresados no son válidos.')
      return
    }

    const { error } = await supabase.from('tratamientos_faciales').update({
      tratamiento: nombreNuevo.trim(),
      precio_cobrado: Number(precioNuevo),
      comision: Number(comisionNueva),
      fecha: fechaNueva,
      medio_pago: medioNuevo
    }).eq('id', t.id)

    if (error) {
      alert('Error al editar: ' + error.message)
      return
    }

    await cargarInventario()
    alert('Tratamiento actualizado.')
  }

  async function eliminarTratamiento(t) {
    if (!window.confirm('¿Eliminar este tratamiento?')) return

    const { error } = await supabase.from('tratamientos_faciales').delete().eq('id', t.id)

    if (error) {
      alert('Error al eliminar: ' + error.message)
      return
    }

    await cargarInventario()
  }

  // Registrar gastos de productos
  async function registrarGasto(e) {
    e.preventDefault()

    if (!descripcionGasto.trim() || Number(montoGasto) <= 0) {
      alert('Ingresa una descripción y un monto válido.')
      return
    }

    const { error } = await supabase.from('gastos_caja_productos').insert({
      fecha: fechaGasto,
      descripcion: descripcionGasto.trim(),
      monto: Number(montoGasto),
      medio_pago: medioGasto
    })

    if (error) {
      alert('Error al registrar gasto: ' + error.message)
      return
    }

    setDescripcionGasto('')
    setMontoGasto('')
    await cargarInventario()
    alert('Gasto registrado.')
  }

  async function eliminarGasto(g) {
    if (!window.confirm('¿Eliminar este gasto?')) return

    const { error } = await supabase.from('gastos_caja_productos').delete().eq('id', g.id)

    if (error) {
      alert('Error al eliminar gasto: ' + error.message)
      return
    }

    await cargarInventario()
  }

  return (
    <div className="inventario">
      <h1>📦 Inventario PatagoniaFit</h1>
      <p>Control de productos, ventas, tratamientos faciales y caja independiente.</p>

      <div className="inventario-menu">
        <button type="button" onClick={() => setSeccion('productos')}>Productos</button>
        <button type="button" onClick={() => setSeccion('ventas')}>Ventas</button>
        <button type="button" onClick={() => setSeccion('tratamientos')}>Tratamientos faciales</button>
        <button type="button" onClick={() => setSeccion('caja')}>Caja de productos</button>
      </div>

      {cargando ? <p>Cargando inventario...</p> : (
        <>
          <h2>Resumen del inventario</h2>
          <div className="inventario-resumen">
            <div className="card">
              <h3>Productos registrados</h3>
              <p>{productos.length}</p>
            </div>
            <div className="card">
              <h3>Valor de compra del stock</h3>
              <p>{dinero(valorCompra)}</p>
            </div>
            <div className="card">
              <h3>Valor de venta del stock</h3>
              <p>{dinero(valorVenta)}</p>
            </div>
          </div>

          {seccion === 'productos' && (
            <>
              <h2>Registrar producto</h2>
              <form onSubmit={registrarProducto}>
                <label>Nombre</label>
                <input value={nombre} onChange={e => setNombre(e.target.value)} required />

                <label>Categoría</label>
                <input value={categoria} onChange={e => setCategoria(e.target.value)} />

                <label>Proveedor</label>
                <input value={proveedor} onChange={e => setProveedor(e.target.value)} />

                <label>Costo de compra unitario</label>
                <input type="number" min="0" step="1" value={costo} onChange={e => setCosto(e.target.value)} required />

                <label>Precio de venta unitario</label>
                <input type="number" min="0" step="1" value={precio} onChange={e => setPrecio(e.target.value)} required />

                <label>Stock inicial</label>
                <input type="number" min="0" step="1" value={stockInicial} onChange={e => setStockInicial(e.target.value)} />

                <label>Stock mínimo</label>
                <input type="number" min="0" step="1" value={stockMinimo} onChange={e => setStockMinimo(e.target.value)} />

                <button type="submit">Guardar producto</button>
              </form>

              <h2>Agregar unidades a un producto</h2>
              <form onSubmit={registrarReposicion}>
                <label>Producto</label>
                <select value={productoReposicion} onChange={e => {
                  setProductoReposicion(e.target.value)
                  const p = productos.find(x => String(x.id) === e.target.value)
                  if (p) setCostoReposicion(String(p.costo_compra))
                }} required>
                  <option value="">Seleccionar producto</option>
                  {productos.map(p => <option key={p.id} value={p.id}>{p.nombre} (stock: {p.stock})</option>)}
                </select>

                <label>Cantidad que se agrega</label>
                <input type="number" min="1" step="1" value={cantidadReposicion} onChange={e => setCantidadReposicion(e.target.value)} required />

                <label>Costo unitario de compra</label>
                <input type="number" min="0" step="1" value={costoReposicion} onChange={e => setCostoReposicion(e.target.value)} required />

                <label>Fecha</label>
                <input type="date" value={fechaReposicion} onChange={e => setFechaReposicion(e.target.value)} required />

                <label>Medio de pago</label>
                <select value={medioReposicion} onChange={e => setMedioReposicion(e.target.value)}>
                  <option>Efectivo</option>
                  <option>Transferencia</option>
                </select>

                <h3>Total de reposición: {dinero(Number(cantidadReposicion || 0) * Number(costoReposicion || 0))}</h3>
                <button type="submit">Agregar stock y registrar compra</button>
              </form>

              <h2>Listado de productos</h2>
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Categoría</th>
                      <th>Proveedor</th>
                      <th>Stock</th>
                      <th>Stock mínimo</th>
                      <th>Costo unitario</th>
                      <th>Precio venta</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {productos.map(p => (
                      <tr key={p.id}>
                        <td>{p.nombre}</td>
                        <td>{p.categoria || '-'}</td>
                        <td>{p.proveedor || '-'}</td>
                        <td>{p.stock}</td>
                        <td>{p.stock_minimo}</td>
                        <td>{dinero(p.costo_compra)}</td>
                        <td>{dinero(p.precio_venta)}</td>
                        <td>{Number(p.stock) <= Number(p.stock_minimo) ? 'Stock bajo' : 'Disponible'}</td>
                        <td>
                          <button type="button" onClick={() => editarProducto(p)}>Editar</button>
                          <button type="button" onClick={() => eliminarProducto(p)}>Eliminar</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {seccion === 'ventas' && (
            <>
              <h2>Registrar venta</h2>
              <form onSubmit={registrarVenta}>
                <label>Producto</label>
                <select value={productoVenta} onChange={e => {
                  setProductoVenta(e.target.value)
                  const p = productos.find(x => String(x.id) === e.target.value)
                  if (p) setPrecioVenta(String(p.precio_venta))
                }} required>
                  <option value="">Seleccionar producto</option>
                  {productos.map(p => <option key={p.id} value={p.id}>{p.nombre} (stock: {p.stock})</option>)}
                </select>

                <label>Cantidad vendida</label>
                <input type="number" min="1" step="1" value={cantidadVenta} onChange={e => setCantidadVenta(e.target.value)} required />

                <label>Precio de venta unitario</label>
                <input type="number" min="0" step="1" value={precioVenta} onChange={e => setPrecioVenta(e.target.value)} required />

                <label>Fecha</label>
                <input type="date" value={fechaVenta} onChange={e => setFechaVenta(e.target.value)} required />

                <label>Medio de pago</label>
                <select value={medioVenta} onChange={e => setMedioVenta(e.target.value)}>
                  <option>Efectivo</option>
                  <option>Transferencia</option>
                </select>

                <h3>Total venta: {dinero(Number(cantidadVenta || 0) * Number(precioVenta || 0))}</h3>
                <button type="submit">Registrar venta</button>
              </form>

              <h2>Historial de ventas</h2>
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Producto</th>
                      <th>Cantidad</th>
                      <th>Medio de pago</th>
                      <th>Total</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ventas.map(v => {
                      const d = ventasDetalle.find(x => x.venta_id === v.id)
                      return (
                        <tr key={v.id}>
                          <td>{v.fecha}</td>
                          <td>{d?.producto_nombre || v.observacion || '-'}</td>
                          <td>{d?.cantidad || '-'}</td>
                          <td>{v.medio_pago}</td>
                          <td>{dinero(v.total)}</td>
                          <td><button type="button" onClick={() => eliminarVenta(v)}>Eliminar</button></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {seccion === 'tratamientos' && (
            <>
              <h2>Registrar tratamiento facial</h2>
              <form onSubmit={registrarTratamiento}>
                <label>Nombre del tratamiento</label>
                <input value={nombreTratamiento} onChange={e => setNombreTratamiento(e.target.value)} placeholder="Ingresar tratamiento" required />

                <label>Precio cobrado al cliente</label>
                <input type="number" min="0" step="1" value={precioTratamiento} onChange={e => setPrecioTratamiento(e.target.value)} required />

                <label>Comisión de la profesional</label>
                <input type="number" min="0" step="1" value={comisionTratamiento} onChange={e => setComisionTratamiento(e.target.value)} required />

                <label>Fecha</label>
                <input type="date" value={fechaTratamiento} onChange={e => setFechaTratamiento(e.target.value)} required />

                <label>Medio de pago</label>
                <select value={medioTratamiento} onChange={e => setMedioTratamiento(e.target.value)}>
                  <option>Efectivo</option>
                  <option>Transferencia</option>
                </select>

                <h3>Ingreso PatagoniaFit: {dinero(Number(precioTratamiento || 0) - Number(comisionTratamiento || 0))}</h3>
                <button type="submit">Registrar tratamiento</button>
              </form>

              <h2>Historial de tratamientos</h2>
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Tratamiento</th>
                      <th>Precio cobrado</th>
                      <th>Comisión</th>
                      <th>Ingreso PatagoniaFit</th>
                      <th>Medio de pago</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tratamientos.map(t => (
                      <tr key={t.id}>
                        <td>{t.fecha}</td>
                        <td>{t.tratamiento}</td>
                        <td>{dinero(t.precio_cobrado)}</td>
                        <td>{dinero(t.comision)}</td>
                        <td>{dinero(Number(t.precio_cobrado) - Number(t.comision))}</td>
                        <td>{t.medio_pago}</td>
                        <td>
                          <button type="button" onClick={() => editarTratamiento(t)}>Editar</button>
                          <button type="button" onClick={() => eliminarTratamiento(t)}>Eliminar</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {seccion === 'caja' && (
            <>
              <h2>💰 Caja independiente de productos y tratamientos</h2>

              <div className="inventario-resumen">
                <div className="card">
                  <h3>Ingresos por ventas</h3>
                  <p>{dinero(totalVentas)}</p>
                </div>
                <div className="card">
                  <h3>Ingresos por tratamientos</h3>
                  <p>{dinero(totalTratamientos)}</p>
                </div>
                <div className="card">
                  <h3>Compras de productos</h3>
                  <p>{dinero(totalCompras)}</p>
                </div>
                <div className="card">
                  <h3>Otros gastos</h3>
                  <p>{dinero(totalGastos)}</p>
                </div>
                <div className="card">
                  <h3>Comisiones</h3>
                  <p>{dinero(totalComisiones)}</p>
                </div>
                <div className="card">
                  <h3>Saldo histórico</h3>
                  <p>{dinero(saldoCaja)}</p>
                </div>
              </div>

              <hr />

              <h2>📅 Cierre mensual</h2>
              <p>Selecciona el mes que deseas revisar. Los valores se calculan usando los movimientos registrados en ese período.</p>

              <label>Mes del cierre</label>
              <input
                type="month"
                value={periodo}
                onChange={e => setPeriodo(e.target.value)}
              />

              <div className="inventario-resumen">
                <div className="card">
                  <h3>Ventas del mes</h3>
                  <p>{dinero(ingresoVentasMes)}</p>
                </div>
                <div className="card">
                  <h3>Tratamientos del mes</h3>
                  <p>{dinero(ingresoTratamientosMes)}</p>
                </div>
                <div className="card">
                  <h3>Compras del mes</h3>
                  <p>{dinero(comprasTotalMes)}</p>
                </div>
                <div className="card">
                  <h3>Otros gastos del mes</h3>
                  <p>{dinero(gastosTotalMes)}</p>
                </div>
                <div className="card">
                  <h3>Comisiones del mes</h3>
                  <p>{dinero(comisionesMes)}</p>
                </div>
                <div className="card">
                  <h3>Saldo del mes</h3>
                  <p>{dinero(saldoMes)}</p>
                </div>
              </div>

              <h3>Resultado del cierre: {dinero(saldoMes)}</h3>
              <p>
                Cálculo: ventas + tratamientos - compras - otros gastos - comisiones.
                Las comisiones se descuentan una sola vez.
              </p>

              <h2>Registrar otro gasto de productos</h2>
              <form onSubmit={registrarGasto}>
                <label>Descripción</label>
                <input value={descripcionGasto} onChange={e => setDescripcionGasto(e.target.value)} required />

                <label>Monto</label>
                <input type="number" min="1" step="1" value={montoGasto} onChange={e => setMontoGasto(e.target.value)} required />

                <label>Fecha</label>
                <input type="date" value={fechaGasto} onChange={e => setFechaGasto(e.target.value)} required />

                <label>Medio de pago</label>
                <select value={medioGasto} onChange={e => setMedioGasto(e.target.value)}>
                  <option>Efectivo</option>
                  <option>Transferencia</option>
                </select>

                <button type="submit">Registrar gasto</button>
              </form>

              <h2>Detalle de ventas del mes</h2>
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr><th>Fecha</th><th>Medio de pago</th><th>Total</th></tr>
                  </thead>
                  <tbody>
                    {ventasMes.map(v => (
                      <tr key={v.id}>
                        <td>{v.fecha}</td>
                        <td>{v.medio_pago}</td>
                        <td>{dinero(v.total)}</td>
                      </tr>
                    ))}
                    {ventasMes.length === 0 && <tr><td colSpan="3">Sin ventas en este mes.</td></tr>}
                  </tbody>
                </table>
              </div>

              <h2>Detalle de tratamientos del mes</h2>
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr><th>Fecha</th><th>Tratamiento</th><th>Precio</th><th>Comisión</th><th>Ingreso PatagoniaFit</th></tr>
                  </thead>
                  <tbody>
                    {tratamientosMes.map(t => (
                      <tr key={t.id}>
                        <td>{t.fecha}</td>
                        <td>{t.tratamiento}</td>
                        <td>{dinero(t.precio_cobrado)}</td>
                        <td>{dinero(t.comision)}</td>
                        <td>{dinero(Number(t.precio_cobrado) - Number(t.comision))}</td>
                      </tr>
                    ))}
                    {tratamientosMes.length === 0 && <tr><td colSpan="5">Sin tratamientos en este mes.</td></tr>}
                  </tbody>
                </table>
              </div>

              <h2>Compras de productos del mes</h2>
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr><th>Fecha</th><th>Proveedor</th><th>Medio de pago</th><th>Observación</th><th>Total</th></tr>
                  </thead>
                  <tbody>
                    {comprasMes.map(c => (
                      <tr key={c.id}>
                        <td>{c.fecha}</td>
                        <td>{c.proveedor || '-'}</td>
                        <td>{c.medio_pago}</td>
                        <td>{c.observacion || '-'}</td>
                        <td>{dinero(c.total)}</td>
                      </tr>
                    ))}
                    {comprasMes.length === 0 && <tr><td colSpan="5">Sin compras en este mes.</td></tr>}
                  </tbody>
                </table>
              </div>

              <h2>Otros gastos del mes</h2>
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr><th>Fecha</th><th>Descripción</th><th>Medio de pago</th><th>Monto</th><th>Acciones</th></tr>
                  </thead>
                  <tbody>
                    {gastosMes.map(g => (
                      <tr key={g.id}>
                        <td>{g.fecha}</td>
                        <td>{g.descripcion}</td>
                        <td>{g.medio_pago}</td>
                        <td>{dinero(g.monto)}</td>
                        <td><button type="button" onClick={() => eliminarGasto(g)}>Eliminar</button></td>
                      </tr>
                    ))}
                    {gastosMes.length === 0 && <tr><td colSpan="5">Sin gastos en este mes.</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}

export default Inventario


