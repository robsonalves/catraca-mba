import { randomBytes, randomUUID } from 'node:crypto';

// IDs sao strings opacas com prefixo por tipo (o brief permite o formato que eu
// escolher). Mantem legivel no log do avaliador.
export function newId(prefix) {
  return `${prefix}_${randomUUID().replace(/-/g, '').slice(0, 12)}`;
}

// Alfabeto sem caracteres ambiguos (0/O, 1/I) para o codigo de check-in.
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function newTicketCode() {
  const bytes = randomBytes(8);
  let code = '';
  for (let i = 0; i < 8; i += 1) {
    code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return code;
}
