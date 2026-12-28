import { findUserById } from './service.js';

// Carrega o usuario da sessao em req.user para todas as rotas web.
export async function loadUser(req, _res, next) {
  try {
    req.user = req.session?.userId ? await findUserById(req.session.userId) : null;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireParticipant(req, res, next) {
  if (!req.user || req.user.role !== 'participant') {
    return res.redirect('/login');
  }
  next();
}

// R13: participante e visitante nao acessam a area de organizador.
export function requireOrganizer(req, res, next) {
  if (!req.user || req.user.role !== 'organizer') {
    return res.redirect('/login');
  }
  next();
}
