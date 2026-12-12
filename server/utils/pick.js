// Copies only the allowed keys from the request body.
// Anything else (id, _id, createdAt, updatedAt, ...) is ignored.
export default function pick(source, allowedKeys) {
  const result = {};
  if (!source || typeof source !== 'object') return result;
  for (const key of allowedKeys) {
    if (Object.hasOwn(source, key)) {
      result[key] = source[key];
    }
  }
  return result;
}
