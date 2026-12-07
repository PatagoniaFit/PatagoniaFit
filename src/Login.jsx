import { useState } from 'react'
import { supabase } from './lib/supabase'

function Login() {
  const [usuario, setUsuario] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  async function iniciarSesion(e) {
  e.preventDefault()
  setError('')

  if (usuario.trim().toLowerCase() !== 'admin') {
    setError('Usuario incorrecto.')
    return
  }

  setCargando(true)

    const { error } = await supabase.auth.signInWithPassword({
      email: 'rodrigoburgosreyes1994@gmail.com',
      password: contrasena
    })

    if (error) {
      setError('Usuario o contraseña incorrectos.')
    }

    setCargando(false)
  }

  return (
    <div className="login-container">
      <form className="login-form" onSubmit={iniciarSesion}>
        <h1>🏋️ PatagoniaFit</h1>
        <p>Acceso de administrador</p>

        <input
          type="text"
          placeholder="Usuario"
          value={usuario}
          onChange={(e) => setUsuario(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Contraseña"
          value={contrasena}
          onChange={(e) => setContrasena(e.target.value)}
          required
        />

        {error && <p>{error}</p>}

        <button type="submit" disabled={cargando}>
          {cargando ? 'Ingresando...' : 'Iniciar sesión'}
        </button>
      </form>
    </div>
  )
}

export default Login
