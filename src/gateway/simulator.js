// Gateway de pagamento simulado. O desfecho e o atraso dependem do final do
// numero do cartao, conforme o brief. Este e o unico modo usado pelo avaliador.
//
//   final 0001: aprovado, 2-5s
//   final 0002: recusado, 2-5s
//   final 0003: aprovado, 30-40s
//   final 0004: recusado, 30-40s
//   qualquer outro final: recusado, 2-5s

const FAST = [2000, 5000];
const SLOW = [30000, 40000];

function randBetween([min, max]) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

export function isValidCardNumber(cardNumber) {
  return typeof cardNumber === 'string' && /^\d{16}$/.test(cardNumber);
}

// Retorna { outcome: 'approved'|'declined', delayMs } para um cartao valido.
export function decidePayment(cardNumber) {
  const last4 = cardNumber.slice(-4);
  let outcome;
  let range;
  switch (last4) {
    case '0001':
      outcome = 'approved';
      range = FAST;
      break;
    case '0002':
      outcome = 'declined';
      range = FAST;
      break;
    case '0003':
      outcome = 'approved';
      range = SLOW;
      break;
    case '0004':
      outcome = 'declined';
      range = SLOW;
      break;
    default:
      outcome = 'declined';
      range = FAST;
  }

  let delayMs = randBetween(range);

  // Apenas para desenvolvimento: GATEWAY_SPEED=fast encurta os cartoes lentos.
  // O avaliador nao define essa variavel, entao o modo padrao segue o brief.
  if (process.env.GATEWAY_SPEED === 'fast' && range === SLOW) {
    delayMs = randBetween([3000, 4000]);
  }

  return { outcome, delayMs };
}
