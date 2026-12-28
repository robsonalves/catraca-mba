// Erros de dominio da compra. Cada camada (web, API de parceiros) mapeia para
// a resposta correta (status HTTP ou mensagem na vitrine).
export class InvalidCardError extends Error {
  constructor() {
    super('invalid_card');
    this.name = 'InvalidCardError';
  }
}

export class InvalidRequestError extends Error {
  constructor(message = 'invalid_request') {
    super(message);
    this.name = 'InvalidRequestError';
  }
}

export class EventNotAvailableError extends Error {
  constructor() {
    super('event_not_available');
    this.name = 'EventNotAvailableError';
  }
}

export class SoldOutError extends Error {
  constructor() {
    super('sold_out');
    this.name = 'SoldOutError';
  }
}
