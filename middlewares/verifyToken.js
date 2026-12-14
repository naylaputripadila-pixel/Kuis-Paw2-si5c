const jwt = require('jsonwebtoken');
const { errorHttp } = require('./errorHandler');

function verifyToken(req, res, next) {
  const authorization = req.headers.authorization || '';
  const [scheme, token] = authorization.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw errorHttp(401, 'Token tidak ditemukan');
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    next();
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Token kedaluwarsa' : 'Token tidak valid';
    throw errorHttp(401, message);
  }
}

module.exports = verifyToken;
