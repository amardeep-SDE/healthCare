// utils/ownershipHelper.js

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const isDoctorUser = (user) => user?.role === "doctor";

/**
 * Checks whether the authenticated user owns a clinical record or is the clinic doctor.
 * Unowned (`patient: null`) records are never exposed to arbitrary patients; they match
 * only if `patientEmail` explicitly equals the logged-in user's email.
 */
export const isPatientOwner = (doc, user) => {
  if (isDoctorUser(user)) return true;
  if (!user?._id || !doc) return false;

  if (doc.patient) {
    return String(doc.patient) === String(user._id);
  }

  if (doc.patientEmail && user.email) {
    return (
      String(doc.patientEmail).trim().toLowerCase() ===
      String(user.email).trim().toLowerCase()
    );
  }

  return false;
};

/**
 * Builds a Mongo filter scoped to the authenticated patient, or empty `{}` for the doctor.
 */
export const buildPatientScopeQuery = (user, { allowEmailFallback = false } = {}) => {
  if (isDoctorUser(user)) return {};
  if (!user?._id) return { patient: null };

  if (allowEmailFallback && user.email) {
    const emailPattern = new RegExp(`^${escapeRegex(user.email.trim())}$`, "i");
    return {
      $or: [
        { patient: user._id },
        { patient: null, patientEmail: emailPattern },
      ],
    };
  }

  return { patient: user._id };
};
