import { Router } from 'express';
import { getEventById, listPublishedEvents } from '../events/service.js';
import { availableSeats, createPurchase, listTicketsForUser } from '../purchases/service.js';
import { EventNotAvailableError, InvalidCardError, SoldOutError } from '../purchases/errors.js';
import { requireParticipant } from '../auth/middleware.js';

export const storefrontRouter = Router();

// Vitrine: so eventos publicados e nao cancelados (R02).
storefrontRouter.get('/', async (_req, res, next) => {
  try {
    const events = await listPublishedEvents();
    const withSeats = await Promise.all(
      events.map(async (e) => ({ ...e, available: await availableSeats(e) })),
    );
    res.render('storefront/index', { events: withSeats });
  } catch (err) {
    next(err);
  }
});

storefrontRouter.get('/events/:id', async (req, res, next) => {
  try {
    const event = await getEventById(req.params.id);
    // Rascunho ou cancelado nao aparecem na vitrine (R02).
    if (!event || event.status !== 'published' || event.cancelled) {
      return res.status(404).render('storefront/not-found');
    }
    const available = await availableSeats(event);
    res.render('storefront/event', { event, available, error: null, flash: req.query.flash || null });
  } catch (err) {
    next(err);
  }
});

// Compra pela vitrine, feita pelo participante (R06). Nasce pendente.
storefrontRouter.post('/events/:id/purchase', requireParticipant, async (req, res, next) => {
  try {
    const event = await getEventById(req.params.id);
    if (!event || event.status !== 'published' || event.cancelled) {
      return res.status(404).render('storefront/not-found');
    }
    const { cardNumber } = req.body;
    try {
      await createPurchase({
        eventId: event.id,
        buyerEmail: req.user.email,
        cardNumber: (cardNumber || '').replace(/\s/g, ''),
        channel: 'web',
        buyerUserId: req.user.id,
      });
      return res.redirect('/my-tickets');
    } catch (err) {
      const available = await availableSeats(event);
      let message = 'Nao foi possivel concluir a compra.';
      if (err instanceof SoldOutError) message = 'Ingressos esgotados';
      else if (err instanceof InvalidCardError) message = 'Numero de cartao invalido (16 digitos).';
      else if (err instanceof EventNotAvailableError) message = 'Evento indisponivel.';
      else throw err;
      return res.status(err instanceof SoldOutError ? 409 : 400).render('storefront/event', {
        event,
        available,
        error: message,
        flash: null,
      });
    }
  } catch (err) {
    next(err);
  }
});

// "Meus ingressos" (R09): evento, status e codigo de cada ingresso comprado.
storefrontRouter.get('/my-tickets', requireParticipant, async (req, res, next) => {
  try {
    const tickets = await listTicketsForUser(req.user.id);
    res.render('participant/my-tickets', { tickets });
  } catch (err) {
    next(err);
  }
});
