import { Router } from 'express';
import { requireOrganizer } from '../auth/middleware.js';
import {
  EventOperationError,
  EventValidationError,
  cancelEvent,
  createEvent,
  getEventForOrganizer,
  listOrganizerEvents,
  publishEvent,
  updateEvent,
} from '../events/service.js';
import { availableSeats } from '../purchases/service.js';
import { buildPanel } from '../panel/service.js';
import { performCheckin } from '../checkin/service.js';

export const organizerRouter = Router();

organizerRouter.use(requireOrganizer);

organizerRouter.get('/', async (req, res, next) => {
  try {
    const events = await listOrganizerEvents(req.user.id);
    res.render('organizer/list', { events });
  } catch (err) {
    next(err);
  }
});

organizerRouter.get('/events/new', (req, res) => {
  res.render('organizer/new', { error: null, values: {} });
});

organizerRouter.post('/events', async (req, res, next) => {
  try {
    const event = await createEvent(req.user.id, mapEventInput(req.body));
    res.redirect(`/organizer/events/${event.id}`);
  } catch (err) {
    if (err instanceof EventValidationError) {
      return res.status(400).render('organizer/new', { error: err.message, values: req.body });
    }
    next(err);
  }
});

// Pagina de gestao do evento (R04). R13: so o dono ve os dados; de outro
// organizador (ou acesso direto ao endereco) nao exibe dado nenhum.
organizerRouter.get('/events/:id', async (req, res, next) => {
  try {
    const event = await getEventForOrganizer(req.user.id, req.params.id);
    if (!event) return res.status(404).render('organizer/not-found');
    await renderManage(res, event, {});
  } catch (err) {
    next(err);
  }
});

organizerRouter.post('/events/:id', async (req, res, next) => {
  try {
    const event = await getEventForOrganizer(req.user.id, req.params.id);
    if (!event) return res.status(404).render('organizer/not-found');
    try {
      await updateEvent(req.user.id, req.params.id, mapEventInput(req.body));
      return res.redirect(`/organizer/events/${req.params.id}?flash=Evento+atualizado`);
    } catch (err) {
      if (err instanceof EventValidationError || err instanceof EventOperationError) {
        const fresh = await getEventForOrganizer(req.user.id, req.params.id);
        return renderManage(res, fresh, { editError: err.message, status: 400 });
      }
      throw err;
    }
  } catch (err) {
    next(err);
  }
});

organizerRouter.post('/events/:id/publish', async (req, res, next) => {
  try {
    await publishEvent(req.user.id, req.params.id);
    res.redirect(`/organizer/events/${req.params.id}?flash=Evento+publicado`);
  } catch (err) {
    if (err instanceof EventOperationError) {
      const fresh = await getEventForOrganizer(req.user.id, req.params.id);
      if (!fresh) return res.status(404).render('organizer/not-found');
      return renderManage(res, fresh, { opError: err.message, status: 400 });
    }
    next(err);
  }
});

organizerRouter.post('/events/:id/cancel', async (req, res, next) => {
  try {
    await cancelEvent(req.user.id, req.params.id);
    res.redirect(`/organizer/events/${req.params.id}?flash=Evento+cancelado`);
  } catch (err) {
    if (err instanceof EventOperationError) {
      const fresh = await getEventForOrganizer(req.user.id, req.params.id);
      if (!fresh) return res.status(404).render('organizer/not-found');
      return renderManage(res, fresh, { opError: err.message, status: 400 });
    }
    next(err);
  }
});

organizerRouter.post('/events/:id/checkin', async (req, res, next) => {
  try {
    const event = await getEventForOrganizer(req.user.id, req.params.id);
    if (!event) return res.status(404).render('organizer/not-found');
    const result = await performCheckin(event, req.body.code);
    await renderManage(res, event, { checkinResult: result });
  } catch (err) {
    next(err);
  }
});

function mapEventInput(body) {
  return {
    name: body.name,
    startsAt: body.startsAt,
    location: body.location,
    capacity: body.capacity,
    price: body.price,
  };
}

async function renderManage(res, event, { editError = null, opError = null, checkinResult = null, status = 200 }) {
  const [available, panel] = await Promise.all([availableSeats(event), buildPanel(event)]);
  res.status(status).render('organizer/manage', {
    event,
    available,
    panel,
    editError,
    opError,
    checkinResult,
    flash: res.req.query.flash || null,
  });
}
