import { Router } from 'express';
import { isValidEmail } from '../auth/service.js';
import { getEventById, listPublishedEvents } from '../events/service.js';
import { availableSeats, createPurchase, findTicketById } from '../purchases/service.js';
import { EventNotAvailableError, InvalidCardError, SoldOutError } from '../purchases/errors.js';
import { isValidCardNumber } from '../gateway/simulator.js';

export const partnerRouter = Router();

// Toda rota exige X-Api-Key valido; senao 401 unauthorized.
partnerRouter.use((req, res, next) => {
  const key = req.get('X-Api-Key');
  if (!key || key !== process.env.PARTNER_API_KEY) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  next();
});

// Eventos a venda (publicados e nao cancelados), com availableSeats de R05.
partnerRouter.get('/events', async (_req, res, next) => {
  try {
    const events = await listPublishedEvents();
    const payload = await Promise.all(
      events.map(async (e) => ({
        id: e.id,
        name: e.name,
        startsAt: new Date(e.starts_at).toISOString(),
        priceCents: e.price_cents,
        availableSeats: await availableSeats(e),
      })),
    );
    res.status(200).json(payload);
  } catch (err) {
    next(err);
  }
});

// Compra de um ingresso. Ordem dos erros apos a chave: 422 corpo invalido ->
// 404 evento indisponivel -> 409 sem vaga.
partnerRouter.post('/events/:eventId/purchases', async (req, res, next) => {
  try {
    const body = req.body || {};
    const { buyerEmail, cardNumber } = body;

    if (!buyerEmail || !isValidEmail(buyerEmail) || !isValidCardNumber(cardNumber)) {
      return res.status(422).json({ error: 'invalid_request' });
    }

    const ticket = await createPurchase({
      eventId: req.params.eventId,
      buyerEmail,
      cardNumber,
      channel: 'partner',
    });

    return res.status(202).json({ ticketId: ticket.id, code: ticket.code, status: ticket.status });
  } catch (err) {
    if (err instanceof InvalidCardError) return res.status(422).json({ error: 'invalid_request' });
    if (err instanceof EventNotAvailableError) return res.status(404).json({ error: 'event_not_available' });
    if (err instanceof SoldOutError) return res.status(409).json({ error: 'sold_out' });
    return next(err);
  }
});

// Consulta de um ingresso de qualquer canal de venda.
partnerRouter.get('/tickets/:ticketId', async (req, res, next) => {
  try {
    const ticket = await findTicketById(req.params.ticketId);
    if (!ticket) return res.status(404).json({ error: 'ticket_not_found' });
    const event = await getEventById(ticket.event_id);
    return res.status(200).json({
      ticketId: ticket.id,
      code: ticket.code,
      eventId: ticket.event_id,
      status: ticket.status,
      checkedIn: ticket.checked_in,
      eventName: event ? event.name : null,
    });
  } catch (err) {
    next(err);
  }
});
