import { Router } from 'express';
import { authMiddleware, adminMiddleware } from '../middleware/auth.middleware';
import * as auth from '../controllers/auth.controller';
import * as connections from '../controllers/connections.controller';
import * as panels from '../controllers/panels.controller';
import * as profiles from '../controllers/profiles.controller';
import * as users from '../controllers/users.controller';

const router = Router();

// Auth
router.post('/auth/login', auth.login);
router.post('/auth/change-password', authMiddleware, auth.changePassword);
router.get('/auth/me', authMiddleware, auth.me);

// Connections (admin only)
router.get('/connections', authMiddleware, adminMiddleware, connections.list);
router.get('/connections/:id', authMiddleware, adminMiddleware, connections.getById);
router.post('/connections', authMiddleware, adminMiddleware, connections.create);
router.put('/connections/:id', authMiddleware, adminMiddleware, connections.update);
router.delete('/connections/:id', authMiddleware, adminMiddleware, connections.remove);
router.post('/connections/test', authMiddleware, adminMiddleware, connections.testConn);

// Panels
router.get('/panels', authMiddleware, adminMiddleware, panels.list);
router.get('/panels/:id', authMiddleware, adminMiddleware, panels.getById);
router.post('/panels', authMiddleware, adminMiddleware, panels.create);
router.put('/panels/:id', authMiddleware, adminMiddleware, panels.update);
router.delete('/panels/:id', authMiddleware, adminMiddleware, panels.remove);
router.get('/panels/:id/execute', authMiddleware, panels.executePanel);

// Profiles (admin only)
router.get('/profiles', authMiddleware, adminMiddleware, profiles.list);
router.get('/profiles/:id', authMiddleware, adminMiddleware, profiles.getById);
router.post('/profiles', authMiddleware, adminMiddleware, profiles.create);
router.put('/profiles/:id', authMiddleware, adminMiddleware, profiles.update);
router.delete('/profiles/:id', authMiddleware, adminMiddleware, profiles.remove);

// Users (admin only)
router.get('/users', authMiddleware, adminMiddleware, users.list);
router.get('/users/:id', authMiddleware, adminMiddleware, users.getById);
router.post('/users', authMiddleware, adminMiddleware, users.create);
router.put('/users/:id', authMiddleware, adminMiddleware, users.update);
router.patch('/users/:id/password', authMiddleware, adminMiddleware, users.adminChangePassword);
router.delete('/users/:id', authMiddleware, adminMiddleware, users.remove);

export default router;
