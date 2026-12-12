function validate(schema, target = 'body') {
  return (req, _res, next) => {
    try {
      req[target] = schema.parse(req[target]);
      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = { validate };
