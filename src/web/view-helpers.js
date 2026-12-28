// Rotulos exibidos na interface (R: na interface aparece o rotulo; na API, o valor).
export const STATUS_LABELS = {
  pending: 'pendente',
  confirmed: 'confirmado',
  declined: 'recusado',
  cancelled: 'cancelado',
  refunded: 'estornado',
};

export function statusLabel(status) {
  return STATUS_LABELS[status] || status;
}

export function money(cents) {
  return `R$ ${(cents / 100).toFixed(2).replace('.', ',')}`;
}

export function formatDateTime(value) {
  const d = new Date(value);
  return d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

// Valor para <input type="datetime-local"> (sem segundos, hora local).
export function toDateTimeLocal(value) {
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
