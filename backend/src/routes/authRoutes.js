import { Router } from 'express';
import {
  register,
  login,
  getMe,
  logout,
  getLeaderboard,
} from '../controllers/authController.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', getMe);
router.post('/logout', logout);
router.get('/leaderboard', getLeaderboard);

export default router;
