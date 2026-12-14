const { errorHttp } = require('./errorHandler');

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      throw errorHttp(403, 'Akses ditolak');
    }
    next();
  };
}

module.exports = requireRole;
