export default function Estado({ tipo = 'info', titulo, children, accion, onAccion }) {
  return <section className={`notice notice-${tipo}`} role={tipo === 'error' ? 'alert' : 'status'}>
    <h2>{titulo}</h2>
    <div>{children}</div>
    {accion && <button className="button secondary" onClick={onAccion}>{accion}</button>}
  </section>;
}
