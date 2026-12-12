// One shared toJSON transform for every model:
// expose `id` instead of `_id`, and never send `__v`.
export const toJSONOptions = {
  versionKey: false,
  transform(doc, ret) {
    if (ret._id !== undefined) {
      ret.id = ret._id.toString();
      delete ret._id;
    }
    return ret;
  },
};
