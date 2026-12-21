const jwt = require('jsonwebtoken');
const { errorHttp } = require('./errorHandler');

function optionalToken(req, res, next) {
  const authorization = req.headers.authorization;
  if (!authorization) return next();

  const [scheme, token] = authorization.split(' ');
  if (scheme !== 'Bearer' || !token) throw errorHttp(401, 'Token tidak valid');

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    next();
  } catch (error) {
    throw errorHttp(401, error.name === 'TokenExpiredError' ? 'Token kedaluwarsa' : 'Token tidak valid');
  }
}

module.exports = optionalToken;
