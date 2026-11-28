const clean = (value) => {
  if (Array.isArray(value)) return value.map(clean);

  if (value && typeof value === "object") {
    const output = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith("$") || key.includes(".")) continue; // drop dangerous keys
      output[key] = clean(val);
    }
    return output;
  }

  return value;
};

export const sanitizeBody = (req, res, next) => {
  if (req.body && typeof req.body === "object") {
    req.body = clean(req.body);
  }
  next();
};