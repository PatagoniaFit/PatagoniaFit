 import { useState, useEffect } from 'react'
 import { supabase } from './lib/supabase'
 import './App.css'
 import Login from './Login'

function App() {
  const [productos, setProductos] = useState([])
  const [cargandoProductos, setCargandoProductos] = useState(false)

  const [sesion, setSesion] = useState(null)
  const [verificandoSesion, setVerificandoSesion] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSesion(session)
      setVerificandoSesion(false)
    })

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_event, session) => {
        setSesion(session)
        setVerificandoSesion(false)
      })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
  async function probarConexion() {
    const { data, error } = await supabase
      .from('socios')
      .select('*')
      .limit(1)

    if (error) {
      console.error('Error de conexión:', error.message)
    } else {
      console.log('PatagoniaFit conectado a Supabase:', data)
    }
  }

  probarConexion()
}, [])

  const [seccion, setSeccion] = useState('inicio')
  const [datosCargados, setDatosCargados] = useState(false)
  const [socios, setSocios] = useState(() => {
  const guardados = localStorage.getItem('patagoniafit_socios')
  return guardados ? JSON.parse(guardados) : []
})

const [pagos, setPagos] = useState(() => {
  const guardados = localStorage.getItem('patagoniafit_pagos')
  return guardados ? JSON.parse(guardados) : []
})
const [gastos, setGastos] = useState(() => {
  const guardados = localStorage.getItem('patagoniafit_gastos')
  return guardados ? JSON.parse(guardados) : []
})

useEffect(() => {
  localStorage.setItem('patagoniafit_socios', JSON.stringify(socios))
}, [socios])

useEffect(() => {
  localStorage.setItem('patagoniafit_pagos', JSON.stringify(pagos))
}, [pagos])
useEffect(() => {
  localStorage.setItem('patagoniafit_gastos', JSON.stringify(gastos))
}, [gastos])
useEffect(() => {
  if (!sesion) {
    setDatosCargados(false)
    return
  }

  if (datosCargados) return

  async function cargarDatos() {
    const [resSocios, resPagos, resGastos] = await Promise.all([
      supabase.from('socios').select('*'),
      supabase.from('pagos').select('*'),
      supabase.from('gastos').select('*')
    ])

    if (resSocios.error || resPagos.error || resGastos.error) {
      console.error(resSocios.error || resPagos.error || resGastos.error)
      alert('No se pudieron cargar los datos desde Supabase.')
      return
    }

    setSocios(resSocios.data.map(s => ({
      id: Number(s.id),
      nombre: s.nombre,
      telefono: s.telefono,
      plan: s.plan,
      fechaInscripcion: s.fecha_inscripcion
  ? new Date(s.fecha_inscripcion + 'T00:00:00').toLocaleDateString('es-CL')
  : '',

fechaVencimiento: s.fecha_vencimiento
  ? new Date(s.fecha_vencimiento + 'T00:00:00').toLocaleDateString('es-CL')
  : ''
    })))

    setPagos(resPagos.data.map(p => ({
      id: Number(p.id),
      socioId: Number(p.socio_id),
      socio: p.socio,
      monto: Number(p.monto),
      fecha: p.fecha,
      destino: p.destino
    })))

    setGastos(resGastos.data.map(g => ({
      id: Number(g.id),
      descripcion: g.descripcion,
      monto: Number(g.monto),
      fecha: g.fecha
    })))

    setDatosCargados(true)
  }

  cargarDatos()
}, [sesion, datosCargados])
 useEffect(() => {
   if (!sesion) return
   
const canal = supabase
    .channel('cambios-patagoniafit')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'socios' },
      () => cargarDatosRealtime()
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'pagos' },
      () => cargarDatosRealtime()
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'gastos' },
      () => cargarDatosRealtime()
    )
    .subscribe()

  async function cargarDatosRealtime() {
    const [s, p, g] = await Promise.all([
      supabase.from('socios').select('*'),
      supabase.from('pagos').select('*'),
      supabase.from('gastos').select('*')
    ])

    if (!s.error && !p.error && !g.error) {
      setSocios(s.data.map(x => ({
        id: Number(x.id),
        nombre: x.nombre,
        telefono: x.telefono,
        plan: x.plan,
        fechaInscripcion: x.fecha_inscripcion
          ? new Date(x.fecha_inscripcion + 'T00:00:00').toLocaleDateString('es-CL')
          : '',
        fechaVencimiento: x.fecha_vencimiento
          ? new Date(x.fecha_vencimiento + 'T00:00:00').toLocaleDateString('es-CL')
          : ''
      })))

      setPagos(p.data.map(x => ({
        id: Number(x.id),
        socioId: Number(x.socio_id),
        socio: x.socio,
        monto: Number(x.monto),
        fecha: x.fecha,
        destino: x.destino
      })))

      setGastos(g.data.map(x => ({
        id: Number(x.id),
        descripcion: x.descripcion,
        monto: Number(x.monto),
        fecha: x.fecha
      })))
    }
  }

  return () => {
    supabase.removeChannel(canal)
  }
}, [sesion])

  const [nombre, setNombre] = useState('')
  const [fechaInscripcion, setFechaInscripcion] = useState(new Date().toISOString().split('T')[0])
  const [telefono, setTelefono] = useState('')
  const [plan, setPlan] = useState('Mensual')
  const [diasPersonalizados, setDiasPersonalizados] = useState(1)
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('Todos')
  const [socioSeleccionado, setSocioSeleccionado] = useState('')
  const [montoPago, setMontoPago] = useState('')
  const [descripcionGasto, setDescripcionGasto] = useState('')
  const [montoGasto, setMontoGasto] = useState('')
  const [fechaGasto, setFechaGasto] = useState(new Date().toISOString().split('T')[0])

  const [fechaPago, setFechaPago] = useState(new Date().toISOString().split('T')[0])
  const [destinoPago, setDestinoPago] = useState('Matías')
  const [mesConsulta, setMesConsulta] = useState(
    new Date().toISOString().slice(0, 7)
  )
  const pagosDelMes = pagos.filter((pago) =>
    pago.fecha && pago.fecha.slice(0, 7) === mesConsulta
  )

  const totalMes = pagosDelMes.reduce(
    (total, pago) => total + Number(pago.monto), 0
  )
const gastosDelMes = gastos.filter((gasto) =>
  gasto.fecha && gasto.fecha.slice(0, 7) === mesConsulta
)

const totalGastosMes = gastosDelMes.reduce(
  (total, gasto) => total + Number(gasto.monto), 0
)

const saldoDisponible = totalMes - totalGastosMes
  const totalEfectivo = pagosDelMes
    .filter((pago) => pago.destino === 'Efectivo')
    .reduce((total, pago) => total + Number(pago.monto), 0)

  const totalMatias = pagosDelMes
    .filter((pago) => pago.destino === 'Matías')
    .reduce((total, pago) => total + Number(pago.monto), 0)

  const totalRodrigo = pagosDelMes
    .filter((pago) => pago.destino === 'Rodrigo')
    .reduce((total, pago) => total + Number(pago.monto), 0)
async function eliminarPago(id) {
  const confirmar = window.confirm('¿Estás seguro de eliminar este pago?')

  if (!confirmar) return

  const { error } = await supabase
    .from('pagos')
    .delete()
    .eq('id', String(id))

  if (error) {
    alert('Error al eliminar el pago: ' + error.message)
    return
  }

  setPagos((pagosActuales) =>
    pagosActuales.filter((pago) => String(pago.id) !== String(id))
  )
}

async function registrarGasto(e) {
  e.preventDefault()

  if (!descripcionGasto.trim() || !montoGasto || Number(montoGasto) <= 0) {
    alert('Ingresa una descripción y un monto válido')
    return
  }

  const nuevoGasto = {
    id: Date.now(),
    descripcion: descripcionGasto,
    monto: Number(montoGasto),
    fecha: fechaGasto
  }

  const { error } = await supabase
  .from('gastos')
  .insert({
    id: String(nuevoGasto.id),
    descripcion: nuevoGasto.descripcion,
    monto: nuevoGasto.monto,
    fecha: nuevoGasto.fecha
  })

if (error) {
  alert('Error al guardar el gasto: ' + error.message)
  return
}

setGastos((gastosActuales) => [...gastosActuales, nuevoGasto])

  setDescripcionGasto('')
  setMontoGasto('')

  alert('Gasto registrado correctamente')
}

async function eliminarGasto(id) {
  const confirmar = window.confirm('¿Estás seguro de eliminar este gasto?')

  if (!confirmar) return

  const { error } = await supabase
    .from('gastos')
    .delete()
    .eq('id', String(id))

  if (error) {
    alert('Error al eliminar el gasto: ' + error.message)
    return
  }

  setGastos((gastosActuales) =>
    gastosActuales.filter((gasto) => String(gasto.id) !== String(id))
  )
}


async function registrarPago(e) {
  e.preventDefault()

  if (!socioSeleccionado || !montoPago || Number(montoPago) <= 0) {
    alert('Selecciona un socio e ingresa un monto válido')
    return
  }

  const socio = socios.find(
    (s) => String(s.id) === String(socioSeleccionado)
  )

  const nuevoPago = {
    id: Date.now(),
    socioId: socioSeleccionado,
    socio: socio ? socio.nombre : 'Socio no encontrado',
    monto: Number(montoPago),
    fecha: fechaPago,
    destino: destinoPago
  }
  const { error } = await supabase
  .from('pagos')
  .insert({
    id: String(nuevoPago.id),
    socio_id: String(nuevoPago.socioId),
    socio: nuevoPago.socio,
    monto: nuevoPago.monto,
    fecha: nuevoPago.fecha,
    destino: nuevoPago.destino
  })

if (error) {
  alert('Error al guardar el pago: ' + error.message)
  return
}

  setPagos((pagosActuales) => [...pagosActuales, nuevoPago])
  setMontoPago('')
  alert('Pago registrado correctamente')
}
  async function eliminarSocio(id) {
  const confirmar = window.confirm('¿Estás seguro de eliminar este socio?')

  if (!confirmar) return

  const { error } = await supabase
    .from('socios')
    .delete()
    .eq('id', String(id))

  if (error) {
    alert('Error al eliminar el socio: ' + error.message)
    return
  }

  setSocios((sociosActuales) =>
    sociosActuales.filter((socio) => String(socio.id) !== String(id))
  )
}

const sociosOrdenados = [...socios].sort((a, b) => {
  const convertirFecha = (fecha) => {
    if (!fecha) return Infinity

    const [dia, mes, anio] = fecha.split('-').map(Number)
    return new Date(anio, mes - 1, dia).getTime()
  }

  return convertirFecha(a.fechaVencimiento) -
         convertirFecha(b.fechaVencimiento)
})

const sociosFiltrados = sociosOrdenados.filter((socio) => {
  const texto = busqueda.toLowerCase()

  const coincideBusqueda =
    socio.nombre.toLowerCase().includes(texto) ||
    String(socio.telefono || '').toLowerCase().includes(texto)

  const estado = obtenerEstado(socio.fechaVencimiento)

  const coincideEstado =
    filtroEstado === 'Todos' || estado === filtroEstado

  return coincideBusqueda && coincideEstado
})
function obtenerEstado(fechaVencimiento) {
  if (!fechaVencimiento) return 'Sin fecha'

  const [dia, mes, anio] = fechaVencimiento.split('-').map(Number)

  const vencimiento = new Date(anio, mes - 1, dia)
  const hoy = new Date()

  hoy.setHours(0, 0, 0, 0)

  const diasRestantes = Math.ceil(
    (vencimiento - hoy) / (1000 * 60 * 60 * 24)
  )

  if (diasRestantes < 0) {
    return 'Vencido'
  }

  if (diasRestantes <= 5) {
    return 'Por vencer'
  }

  return 'Vigente'
}
  async function agregarSocio(e) {
    e.preventDefault()

    if (!nombre.trim()) {
      alert('Ingresa el nombre del socio')
      return
    }

   const fechaInscripcionDate = new Date(fechaInscripcion + 'T12:00:00')

const fechaVencimiento = new Date(fechaInscripcionDate)

if (plan === 'Diario') {
  // Vence el mismo día
} else if (plan === 'Semanal') {
  fechaVencimiento.setDate(fechaVencimiento.getDate() + 7)
} else if (plan === 'Personalizado') {
  fechaVencimiento.setDate(
    fechaVencimiento.getDate() + Number(diasPersonalizados)
  )
}

if (
  plan === 'Mensual' ||
  plan === 'Estudiante' ||
  plan === 'Adulto mayor'
) {
  fechaVencimiento.setMonth(fechaVencimiento.getMonth() + 1)
} else if (plan === 'Semestral') {
  fechaVencimiento.setMonth(fechaVencimiento.getMonth() + 6)
}

const nuevoSocio = {
  id: Date.now(),
  nombre,
  telefono,
  plan,
  fechaInscripcion: fechaInscripcionDate.toLocaleDateString('es-CL'),
  fechaVencimiento: fechaVencimiento.toLocaleDateString('es-CL')
}
const { error } = await supabase
  .from('socios')
  .insert({
    id: String(nuevoSocio.id),
    nombre: nuevoSocio.nombre,
    telefono: nuevoSocio.telefono,
    plan: nuevoSocio.plan,
    fecha_inscripcion: fechaInscripcionDate.toISOString().split('T')[0],
    fecha_vencimiento: fechaVencimiento.toISOString().split('T')[0]
  })

if (error) {
  alert('Error al guardar socio: ' + error.message)
  return
}

    setSocios([...socios, nuevoSocio])
    setNombre('')
    setTelefono('')
    setPlan('Mensual')
    setDiasPersonalizados(1)
  }

  if (verificandoSesion) {
  return <p>Verificando acceso...</p>
}

if (!sesion) {
  return <Login />
}
  return (
    <div className="app">
    <aside className="sidebar">
  <img
    src="/logo-patagoniafit.jpeg"
    alt="Logo PatagoniaFit"
    className="logo-gym"
  />
  <h2>🏋️ PatagoniaFit</h2>
  <p>Gestión del gimnasio</p>

        <button onClick={() => setSeccion('inicio')}>Inicio</button>
        <button onClick={() => setSeccion('socios')}>Socios</button>
        <button onClick={() => setSeccion('pagos')}>Pagos</button>
        <button onClick={() => setSeccion('Gastos')}>Gastos</button>
        <button onClick={() => setSeccion('cierre')}>Cierre de caja</button>
        <button onClick={() => setSeccion('inventario')}>inventario</button>
      </aside>

      <main className="contenido">
        {seccion === 'inicio' && (
          <>
            <h1>Bienvenido a PatagoniaFit</h1>
            <p>Panel de administración del gimnasio</p>
            <h2>Tu gimnasio, bajo control</h2>
            <div className="resumen-inicio">
  <h2>Resumen de PatagoniaFit</h2>

  <p>Socios registrados: {socios.length}</p>

  <p>
    Socios vigentes: {
      socios.filter((socio) =>
        obtenerEstado(socio.fechaVencimiento) === 'Vigente'
      ).length
    }
  </p>

  <p>Recaudación del mes: ${totalMes.toLocaleString('es-CL')}</p>

  <p>Total de gastos: ${totalGastosMes.toLocaleString('es-CL')}</p>

  <h2>Saldo disponible: ${saldoDisponible.toLocaleString('es-CL')}</h2>
</div>

          </>
        )}

        {seccion === 'socios' && (
          <>
            <h1>Registro de socios</h1>

            <form onSubmit={agregarSocio}>
              <input
                placeholder="Nombre completo"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
              />

              <input
                placeholder="Teléfono"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
              />

              <label>Fecha de ingreso:</label>
              <input
                type="date"
                value={fechaInscripcion}
                onChange={(e) => setFechaInscripcion(e.target.value)}
              />

              <select
                value={plan}
                onChange={(e) => setPlan(e.target.value)}
              >
                <option>Mensual</option>
                <option>Semanal</option>
                <option>Diario</option>
                <option>Estudiante</option>
                <option>Adulto mayor</option>
                <option>Semestral</option>
                <option>Personalizado</option>
              </select>
              {plan === 'Personalizado' && (
  <>
    <label>Cantidad de días:</label>
    <input
      type="number"
      min="1"
      value={diasPersonalizados}
      onChange={(e) => setDiasPersonalizados(e.target.value)}
    />
  </>
)}

              <button type="submit">Registrar socio</button>
            </form>

            <h2>Socios registrados: {socios.length}</h2>
<div className="buscador-socios">
  <h3>Buscar socios</h3>

  <input
    type="text"
    placeholder="Buscar por nombre o teléfono..."
    value={busqueda}
    onChange={(e) => setBusqueda(e.target.value)}
  />

  <select
    value={filtroEstado}
    onChange={(e) => setFiltroEstado(e.target.value)}
  >
    <option value="Todos">Todos los socios</option>
    <option value="Vigente">Vigentes</option>
    <option value="Por vencer">Por vencer</option>
    <option value="Vencido">Vencidos</option>
  </select>

  <p>Resultados encontrados: {sociosFiltrados.length}</p>
</div>

            <div className="socios-lista">
  {sociosFiltrados.map((socio) => (
    <div className="socio-card" key={socio.id}>
  <h3>{socio.nombre}</h3>
  <p>
    <strong>Estado:</strong>
<span className={`estado ${obtenerEstado(socio.fechaVencimiento)
 .toLowerCase()
 .replace(' ', '-')}`}>
 {obtenerEstado(socio.fechaVencimiento)}
</span>
  </p>
  <p><strong>Teléfono:</strong> {socio.telefono}</p>
  <p><strong>Plan:</strong> {socio.plan}</p>
  <p><strong>Fecha de inscripción:</strong> {socio.fechaInscripcion}</p>
  <p><strong>Fecha de vencimiento:</strong> {socio.fechaVencimiento}</p>

  <button
    className="btn-eliminar"
    onClick={() => eliminarSocio(socio.id)}
  >
    Eliminar socio
  </button>
</div>


  ))}
</div>
          </>
        )}

        {seccion === 'pagos' && (
  <div className="modulo-pagos">
    <h1>Control de pagos</h1>

    <h2>Registrar nuevo pago</h2>

    <form onSubmit={registrarPago}>

      <label>Seleccionar socio</label>
      <select
        value={socioSeleccionado}
        onChange={(e) => setSocioSeleccionado(e.target.value)}
        required
      >
        <option value="">Seleccionar socio</option>
        {socios.map((socio) => (
          <option key={socio.id} value={socio.id}>
            {socio.nombre.charAt(0).toUpperCase() + socio.nombre.slice(1)}
          </option>
        ))}
      </select>

      <label>Monto a cobrar (CLP)</label>
      <input
        type="number"
        value={montoPago}
        onChange={(e) => setMontoPago(e.target.value)}
        placeholder="Ingresar monto manual"
        min="1"
        required
      />

      <label>Fecha de pago</label>
      <input
        type="date"
        value={fechaPago}
        onChange={(e) => setFechaPago(e.target.value)}
        required
      />

      <label>Destino del pago</label>
      <select
        value={destinoPago}
        onChange={(e) => setDestinoPago(e.target.value)}
      >
        <option value="Matías">Transferencia Matías</option>
        <option value="Rodrigo">Transferencia Rodrigo</option>
        <option value="Efectivo">Efectivo</option>
      </select>

      <button type="submit">Registrar pago</button>

    </form>
    <div className="planilla-mensual">
  <h2>Recaudación mensual</h2>

  <label>Seleccionar mes:</label>
  <input
    type="month"
    value={mesConsulta}
    onChange={(e) => setMesConsulta(e.target.value)}
  />

  <h3>
    Total recaudado: $
    {totalMes.toLocaleString('es-CL')}
  </h3>

  <p>
    Efectivo: ${totalEfectivo.toLocaleString('es-CL')}
  </p>

  <p>
    Transferencia Matías: $
    {totalMatias.toLocaleString('es-CL')}
  </p>

  <p>
    Transferencia Rodrigo: $
    {totalRodrigo.toLocaleString('es-CL')}
  </p>

  <h3>Detalle de pagos</h3>

  {pagosDelMes.map((pago) => (
    <div key={pago.id}>
      <p>Socio: {pago.socio}</p>
      <p>Monto: ${Number(pago.monto).toLocaleString('es-CL')}</p>
      <p>Fecha: {pago.fecha}</p>
      <p>Destino: {pago.destino}</p>

<button
  type="button"
  onClick={() => eliminarPago(pago.id)}
  className="btn-eliminar"
>
  Eliminar pago
</button>

<hr />
</div>

  ))}
</div>
  </div>
)}


{seccion === 'Gastos' && (
  <div className="modulo-gastos">
    <h1>Control de gastos</h1>
<div className="resumen-financiero">
  <h2>Resumen financiero mensual</h2>

  <label>Mes consultado:</label>
  <input
    type="month"
    value={mesConsulta}
    onChange={(e) => setMesConsulta(e.target.value)}
  />

  <h3>
    Total recaudado: ${totalMes.toLocaleString('es-CL')}
  </h3>

  <h3>
    Total gastos: ${totalGastosMes.toLocaleString('es-CL')}
  </h3>

  <h2>
    Saldo disponible: ${saldoDisponible.toLocaleString('es-CL')}
  </h2>
</div>
<button onClick={() => window.print()}>
  Generar informe financiero PDF
</button>
    <h2>Registrar nuevo gasto</h2>

    <form onSubmit={registrarGasto}>
      <label>Descripción del gasto</label>
      <input
        type="text"
        placeholder="Ej: Electricidad, agua, arriendo..."
        value={descripcionGasto}
        onChange={(e) => setDescripcionGasto(e.target.value)}
        required
      />

      <label>Monto del gasto (CLP)</label>
      <input
        type="number"
        placeholder="Ingresar monto"
        value={montoGasto}
        onChange={(e) => setMontoGasto(e.target.value)}
        min="1"
        required
      />

      <label>Fecha del gasto</label>
      <input
        type="date"
        value={fechaGasto}
        onChange={(e) => setFechaGasto(e.target.value)}
        required
      />

      <button type="submit">Registrar gasto</button>
    </form>

    <h2>Gastos registrados</h2>

    {gastosDelMes.map((gasto) => (
      <div key={gasto.id}>
        <p>Descripción: {gasto.descripcion}</p>
        <p>Monto: ${gasto.monto.toLocaleString('es-CL')}</p>
        <p>Fecha: {gasto.fecha}</p>

        <button
  type="button"
  className="btn-eliminar"
  onClick={() => eliminarGasto(gasto.id)}
>
  Eliminar gasto
</button>

        <hr />
      </div>
    ))}
  </div>
)}
{seccion === 'cierre' && (() => {
  const [anio, mes] = mesConsulta.split('-').map(Number)

  const fechaInicio = `${mesConsulta}-19`

  const fechaFinDate = new Date(anio, mes, 18)
  const fechaFin = [
    fechaFinDate.getFullYear(),
    String(fechaFinDate.getMonth() + 1).padStart(2, '0'),
    String(fechaFinDate.getDate()).padStart(2, '0')
  ].join('-')

  const pagosCierre = pagos.filter(
    (p) => p.fecha >= fechaInicio && p.fecha <= fechaFin
  )

  const gastosCierre = gastos.filter(
    (g) => g.fecha >= fechaInicio && g.fecha <= fechaFin
  )

  const totalPagos = pagosCierre.reduce(
    (total, p) => total + Number(p.monto), 0
  )

  const totalGastos = gastosCierre.reduce(
    (total, g) => total + Number(g.monto), 0
  )

  const efectivo = pagosCierre
    .filter((p) => p.destino === 'Efectivo')
    .reduce((total, p) => total + Number(p.monto), 0)

  const matias = pagosCierre
    .filter((p) => p.destino === 'Matías')
    .reduce((total, p) => total + Number(p.monto), 0)

  const rodrigo = pagosCierre
    .filter((p) => p.destino === 'Rodrigo')
    .reduce((total, p) => total + Number(p.monto), 0)

  const saldo = totalPagos - totalGastos

  return (
    <div className="modulo-gastos">
      <h1>Cierre de Caja PatagoniaFit</h1>

      <h2>Período de cierre</h2>

      <label>Seleccionar mes de inicio:</label>
      <input
        type="month"
        value={mesConsulta}
        onChange={(e) => setMesConsulta(e.target.value)}
      />

      <p><strong>Desde:</strong> {fechaInicio}</p>
      <p><strong>Hasta:</strong> {fechaFin}</p>

      <hr />

      <h2>Resumen de ingresos</h2>

      <p>Efectivo: ${efectivo.toLocaleString('es-CL')}</p>
      <p>Transferencia Matías: ${matias.toLocaleString('es-CL')}</p>
      <p>Transferencia Rodrigo: ${rodrigo.toLocaleString('es-CL')}</p>

      <h2>Total recaudado: ${totalPagos.toLocaleString('es-CL')}</h2>

      <hr />

      <h2>Total de gastos</h2>
      <h3>${totalGastos.toLocaleString('es-CL')}</h3>

      <hr />

      <h2>Saldo final de caja</h2>
      <h1>${saldo.toLocaleString('es-CL')}</h1>

      <hr />

      <h2>Detalle de pagos</h2>

      {pagosCierre.length === 0 ? (
        <p>No hay pagos registrados en este período.</p>
      ) : (
        pagosCierre.map((p) => (
          <div key={p.id}>
            <p>Socio: {p.socio}</p>
            <p>Fecha: {p.fecha}</p>
            <p>Destino: {p.destino}</p>
            <p>Monto: ${Number(p.monto).toLocaleString('es-CL')}</p>
            <hr />
          </div>
        ))
      )}

      <h2>Detalle de gastos</h2>

      {gastosCierre.length === 0 ? (
        <p>No hay gastos registrados en este período.</p>
      ) : (
        gastosCierre.map((g) => (
          <div key={g.id}>
            <p>Descripción: {g.descripcion}</p>
            <p>Fecha: {g.fecha}</p>
            <p>Monto: ${Number(g.monto).toLocaleString('es-CL')}</p>
            <hr />
          </div>
        ))
      )}

      <button type="button" onClick={() => window.print()}>
        Imprimir / Guardar cierre en PDF
      </button>
    </div>
  )
})()}
    {seccion === 'inventario' && (
  <div>
    <h2>Inventario de PatagoniaFit</h2>
    <p>Control de productos, compras, ventas y existencias.</p>
    <p>En esta sección administraremos también la caja de productos.</p>
  </div>
)}
      </main>
    </div>
  )
}

export default App