import { Router } from 'express';
import { authenticate, registerParticipant } from '../auth/service.js';

export const authRouter = Router();

const REGISTER_ERRORS = {
  name_required: 'Informe seu nome.',
  invalid_email: 'E-mail invalido.',
  weak_password: 'A senha precisa ter ao menos 6 caracteres.',
  email_taken: 'Ja existe uma conta com esse e-mail.',
};

authRouter.get('/register', (req, res) => {
  if (req.user) return res.redirect('/');
  res.render('participant/register', { error: null, values: {} });
});

authRouter.post('/register', async (req, res, next) => {
  const { name, email, password } = req.body;
  try {
    const user = await registerParticipant({ name, email, password });
    req.session.userId = user.id;
    res.redirect('/my-tickets');
  } catch (err) {
    if (REGISTER_ERRORS[err.message]) {
      return res.status(400).render('participant/register', {
        error: REGISTER_ERRORS[err.message],
        values: { name, email },
      });
    }
    next(err);
  }
});

authRouter.get('/login', (req, res) => {
  if (req.user) return res.redirect(req.user.role === 'organizer' ? '/organizer' : '/');
  res.render('participant/login', { error: null, values: {} });
});

authRouter.post('/login', async (req, res, next) => {
  const { email, password } = req.body;
  try {
    const user = await authenticate(email, password);
    if (!user) {
      return res.status(401).render('participant/login', {
        error: 'Credenciais invalidas.',
        values: { email },
      });
    }
    req.session.userId = user.id;
    res.redirect(user.role === 'organizer' ? '/organizer' : '/');
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});
