// utils/patientCaseHelper.js
import PatientCase from "../models/patientCaseModel.js";

/**
 * Formats a PatientCase document (with optional populated `patient` User doc)
 * so both Doctor EMR and Patient Health Tracker consume consistent fields.
 */
export const formatPatientCaseRecord = (caseDoc) => {
  const plain = typeof caseDoc.toObject === "function" ? caseDoc.toObject() : { ...caseDoc };
  const userObj =
    plain.patient && typeof plain.patient === "object" && plain.patient._id
      ? plain.patient
      : null;

  const patientId = userObj ? userObj._id : plain.patient || null;
  const resolvedName = plain.patientName || userObj?.name || "Clinic Patient";
  const resolvedPhone = plain.patientPhone || userObj?.phone || "Not recorded";
  const resolvedCondition = plain.primaryCondition || "Constitutional Consultation";
  const resolvedImprovement = Number(plain.overallImprovement ?? 0);
  const timelineList = Array.isArray(plain.timeline) ? plain.timeline : [];

  return {
    ...plain,
    id: plain._id,
    patient: patientId,
    patientName: resolvedName,
    patientPhone: resolvedPhone,
    primaryCondition: resolvedCondition,
    overallImprovement: resolvedImprovement,
    // EMR display aliases
    name: resolvedName,
    phone: resolvedPhone,
    condition: resolvedCondition,
    improvementScore: resolvedImprovement,
    avatar: userObj?.avatar || "",
    gender: userObj?.gender || "Unspecified",
    age: userObj?.age || "—",
    bloodGroup: userObj?.bloodGroup || "—",
    city: userObj?.address || "Prayagraj / Online",
    symptomsBrief:
      timelineList[0]?.notes ||
      plain.doctorNotes ||
      "Constitutional case sheet active with Dr. Rashi.",
    totalVisits: Math.max(1, timelineList.length),
    registeredDate: plain.createdAt
      ? new Date(plain.createdAt).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0],
    nextFollowUp: plain.nextFollowUp || "As advised by Dr. Rashi",
    currentRemedy: plain.currentRemedy || "Pending Assessment",
    thermalPreference: plain.thermalPreference || "Not recorded yet",
    familyHistory: plain.familyHistory || "Not recorded yet",
  };
};

/**
 * Ensures a PatientCase exists for a patient (used on registration, login, and booking).
 */
export const ensurePatientCase = async ({
  patientId = null,
  name,
  phone = "",
  concern = "",
  appointmentDate = null,
  appointmentMode = null,
}) => {
  if (!patientId) return null;

  let existing = await PatientCase.findOne({ patient: patientId });

  if (existing) {
    let changed = false;
    if (name && (!existing.patientName || existing.patientName === "Clinic Patient")) {
      existing.patientName = name;
      changed = true;
    }
    if (phone && (!existing.patientPhone || existing.patientPhone === "Not recorded")) {
      existing.patientPhone = phone;
      changed = true;
    }
    if (
      concern &&
      (!existing.primaryCondition || existing.primaryCondition === "Initial Wellness Profile")
    ) {
      existing.primaryCondition = concern;
      existing.treatmentStatus = "Active Treatment";
      changed = true;
    }
    if (appointmentDate) {
      existing.timeline.unshift({
        date: appointmentDate,
        type: appointmentMode || "Consultation",
        notes: concern || "Consultation booked",
        status: "Confirmed",
      });
      changed = true;
    }
    if (changed) {
      await existing.save();
    }
    return existing;
  }

  const initialCondition = concern?.trim() || "Initial Wellness Profile";
  const created = await PatientCase.create({
    patient: patientId,
    patientName: name?.trim() || "Clinic Patient",
    patientPhone: phone?.trim() || "Not recorded",
    primaryCondition: initialCondition,
    treatmentDuration: "Week 1",
    overallImprovement: 0,
    treatmentStatus: concern?.trim() ? "Active Treatment" : "Initial Consult",
    thermalPreference: "To be assessed",
    currentRemedy: "Pending Assessment",
    symptomTracker: [
      {
        symptom: concern?.trim() || "Primary Wellness Complaint",
        initialSeverity: 7,
        currentSeverity: 7,
        unit: "/ 10",
      },
    ],
    timeline: appointmentDate
      ? [
          {
            date: appointmentDate,
            type: appointmentMode || "Consultation",
            notes: initialCondition,
            status: "Confirmed",
          },
        ]
      : [],
  });

  return created;
};
