// utils/mongoLookup.js
import mongoose from "mongoose";

/**
 * Safely look up a Mongoose document by either a valid ObjectId or a human-readable code field.
 * Prevents CastError 500 responses when routes receive business codes like DRR-101 or ORD-204.
 */
export const findDocByIdOrCode = async (Model, identifier, codeField = null) => {
  if (!identifier) return null;

  if (mongoose.Types.ObjectId.isValid(identifier)) {
    const doc = await Model.findById(identifier);
    if (doc) return doc;
  }

  if (codeField) {
    return await Model.findOne({ [codeField]: identifier });
  }

  return null;
};

/**
 * Safely update a Mongoose document by either ObjectId or business code field.
 */
export const updateDocByIdOrCode = async (Model, identifier, codeField, updatePayload) => {
  if (!identifier) return null;

  if (mongoose.Types.ObjectId.isValid(identifier)) {
    const doc = await Model.findByIdAndUpdate(identifier, updatePayload, { new: true });
    if (doc) return doc;
  }

  if (codeField) {
    return await Model.findOneAndUpdate({ [codeField]: identifier }, updatePayload, { new: true });
  }

  return null;
};
