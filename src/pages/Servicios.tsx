import { useEffect, useState } from 'react'
import { getServicios, getMonedas } from '../api'
import type { Servicio } from '../types'

export default function Servicios({ onReservar }: { onReservar: (nombre: string) => void }) {
  const [backendServicios, setBackendServicios] = useState<Servicio[] | null>(null)
  const [error, setError] = useState('')
  const [reintentos, setReintentos] = useState(0)

  useEffect(() => {
    let activo = true

    async function cargar() {
      try {
        const [serviciosRes, monedasRes] = await Promise.allSettled([getServicios(), getMonedas()])
        if (!activo) return

        if (serviciosRes.status !== 'fulfilled') {
          throw serviciosRes.reason
        }

        const serviciosBackend = serviciosRes.value
        const monedas = monedasRes.status === 'fulfilled' ? monedasRes.value : []
        const monedaPorId = new Map(monedas.map((m) => [m._id, m.tipoMoneda]))

        setBackendServicios(
          serviciosBackend.map((s) => {
            const moneda =
              typeof s.monedaServicio === 'string'
                ? (monedaPorId.get(s.monedaServicio) ?? s.monedaServicio)
                : (s.monedaServicio?.tipoMoneda ?? '')
            return {
              id: s._id,
              nombre: s.nombreServicio,
              descripcion: s.descripcionServicio,
              precio: s.precioServicio,
              moneda,
              disponible: s.disponible !== false,
            }
          }),
        )
        setError('')
      } catch {
        if (activo) setError('No se pudo conectar con el backend.')
      }
    }

    cargar()
    return () => {
      activo = false
    }
  }, [reintentos])

  const mostrar = (backendServicios ?? []).filter((s) => s.disponible !== false)

  return (
    <section className="page servicios">
      <h1>Nuestros Servicios</h1>
      <p className="page-subtitle">Conoce los servicios que ofrecemos con sus precios.</p>

      {backendServicios === null && !error && (
        <p className="empty">
          {mostrar.length === 0 ? 'Cargando servicios...' : 'Cargando servicios desde el servidor...'}
        </p>
      )}

      {error && (
        <div className="login-error" role="alert">
          {error}{' '}
          <button
            type="button"
            className="btn btn-small btn-outline"
            onClick={() => setReintentos((r) => r + 1)}
          >
            Reintentar
          </button>
        </div>
      )}

      {mostrar.length === 0 && backendServicios !== null && !error && (
        <p className="empty">No hay servicios registrados.</p>
      )}

      {mostrar.length > 0 && (
        <div className="servicios-grid">
          {mostrar.map((s) => (
            <article key={s.id} className="servicio-card">
              <h3>{s.nombre}</h3>
              <p>{s.descripcion}</p>
              <div className="servicio-footer">
                <span className="precio">
                  {s.moneda} {s.precio}
                </span>
                <button className="btn btn-primary" onClick={() => onReservar(s.nombre)}>
                  Reservar
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}