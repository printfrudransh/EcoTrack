/**
 * EcoTrack Authentication & Authorization Middleware
 */

export function requireAuth(req, res, next) {
  if (req.session && req.session.user && req.session.user.userId) {
    return next();
  }
  return res.status(401).json({
    success: false,
    error: 'Authentication required. Please sign in to proceed.',
  });
}

export function requireAdmin(req, res, next) {
  if (req.session && req.session.user && req.session.user.userId) {
    if (req.session.user.role === 'admin') {
      return next();
    }
    return res.status(403).json({
      success: false,
      error: 'Access denied: Institutional administrator privileges required.',
    });
  }
  return res.status(401).json({
    success: false,
    error: 'Authentication required. Please sign in as an administrator.',
  });
}
