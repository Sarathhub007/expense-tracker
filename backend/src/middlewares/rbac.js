import { ApiError } from './errorHandler.js';

export const requireRole = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required'));
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(new ApiError(403, 'Forbidden: insufficient role permissions'));
  }
  next();
};

export const requirePlan = (...allowedPlans) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required'));
  }
  if (!allowedPlans.includes(req.user.plan) && req.user.role !== 'ADMIN') {
    return next(new ApiError(403, 'This feature requires an active LedgerFlow Pro subscription'));
  }
  next();
};
