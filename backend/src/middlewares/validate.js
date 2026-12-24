export const validate = (schema, target = 'body') => (req, _res, next) => {
  try {
    req[target] = schema.parse(req[target]);
    next();
  } catch (err) {
    next(err);
  }
};
