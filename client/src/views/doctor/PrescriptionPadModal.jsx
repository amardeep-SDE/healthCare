// src/views/doctor/PrescriptionPadModal.jsx
import React, { useEffect, memo } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { FiPlus, FiTrash2, FiSend } from "react-icons/fi";
import { FaPills } from "react-icons/fa";
import { Modal } from "../../components/common/Modal";
import { FieldError } from "../../components/common/FieldError";
import { FIELD_LIMITS, VALIDATION_ERRORS } from "../../utils/formValidation";
import { useAddPrescriptionMutation } from "../../hooks/useAppointmentsQuery";

const getDefaultFollowUpDate = () => {
  const d = new Date();
  d.setDate(d.getDate() + 15);
  return d.toISOString().split("T")[0];
};

const DEFAULT_MEDICINE_ROW = {
  name: "Arnica Montana",
  potency: "200CH",
  form: "Globules / Pills (Size 30)",
  dosage: "4 pills twice daily",
  instructions: "Dissolve on tongue directly. Keep 30 min food gap.",
};

export const PrescriptionPadModal = memo(({ isOpen, onClose, appointment }) => {
  const addMutation = useAddPrescriptionMutation();

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: "onTouched",
    defaultValues: {
      diagnosis: appointment?.concern || "Constitutional Analysis",
      medicines: [{ ...DEFAULT_MEDICINE_ROW }],
      dietRules:
        "Avoid raw onion, raw garlic, and strong coffee during the course.\nDrink adequate water.",
      followUpDate: getDefaultFollowUpDate(),
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "medicines",
  });

  useEffect(() => {
    if (isOpen) {
      reset({
        diagnosis: appointment?.concern || "Constitutional Analysis",
        medicines: [{ ...DEFAULT_MEDICINE_ROW }],
        dietRules:
          "Avoid raw onion, raw garlic, and strong coffee during the course.\nDrink adequate water.",
        followUpDate: getDefaultFollowUpDate(),
      });
    }
  }, [isOpen, appointment?.concern, reset]);

  const onSubmit = async (values) => {
    const payload = {
      appointmentId: appointment?.id,
      patientId: appointment?.patient || appointment?.patientId,
      patientCaseId: appointment?.patientCaseId,
      patientName: appointment?.patientName || "Patient",
      diagnosis: values.diagnosis.trim(),
      medicines: values.medicines,
      dietRestrictions: String(values.dietRules || "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
      followUpDate: values.followUpDate,
    };

    await addMutation.mutateAsync(payload);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Write Prescription • ${appointment?.patientName || "Patient"}`}
      maxWidth="max-w-3xl"
    >
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Diagnosis */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">
            Clinical Diagnosis & Condition *
          </label>
          <input
            type="text"
            maxLength={FIELD_LIMITS.CONDITION_MAX}
            placeholder="e.g. Chronic Eczema / Migraine / IBS"
            {...register("diagnosis", {
              required: VALIDATION_ERRORS.REQUIRED_CONDITION,
              minLength: {
                value: FIELD_LIMITS.CONDITION_MIN,
                message: VALIDATION_ERRORS.CONDITION_MIN,
              },
              maxLength: {
                value: FIELD_LIMITS.CONDITION_MAX,
                message: VALIDATION_ERRORS.CONDITION_MAX,
              },
              validate: (v) =>
                v.trim().length >= FIELD_LIMITS.CONDITION_MIN || VALIDATION_ERRORS.CONDITION_MIN,
            })}
            className={`w-full px-4 py-2.5 rounded-xl border ${
              errors.diagnosis ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
            } bg-white dark:bg-gray-800 text-sm dark:text-white outline-none focus:ring-2 focus:ring-indigo-500`}
          />
          <FieldError message={errors.diagnosis?.message} />
        </div>

        {/* Medicines Dynamic Table */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 flex items-center gap-1.5">
              <FaPills className="text-indigo-600" /> Prescribed Homeopathic Remedies
            </label>
            <button
              type="button"
              onClick={() =>
                append({
                  name: "",
                  potency: "30C",
                  form: "Globules / Pills (Size 30)",
                  dosage: "4 pills twice daily",
                  instructions: "Dissolve directly on tongue.",
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-100 transition"
            >
              <FiPlus /> Add Remedy
            </button>
          </div>

          <div className="space-y-3">
            {fields.map((fieldItem, idx) => {
              const rowErrors = errors.medicines?.[idx] || {};
              return (
                <div
                  key={fieldItem.id}
                  className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <input
                        type="text"
                        maxLength={FIELD_LIMITS.TITLE_MAX}
                        placeholder="Remedy Name (e.g. Nux Vomica)"
                        {...register(`medicines.${idx}.name`, {
                          required: VALIDATION_ERRORS.REQUIRED_REMEDY_NAME,
                          maxLength: {
                            value: FIELD_LIMITS.TITLE_MAX,
                            message: VALIDATION_ERRORS.REMEDY_NAME_MAX,
                          },
                        })}
                        className={`w-full px-3 py-2 rounded-lg border ${
                          rowErrors.name ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
                        } text-xs dark:bg-gray-900 dark:text-white`}
                      />
                      <FieldError message={rowErrors.name?.message} />
                    </div>
                    <select
                      {...register(`medicines.${idx}.potency`)}
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-xs dark:bg-gray-900 dark:text-white h-[34px]"
                    >
                      <option value="6C">6C</option>
                      <option value="30C">30C</option>
                      <option value="200CH">200CH</option>
                      <option value="1M">1M (1000CH)</option>
                      <option value="10M">10M</option>
                      <option value="Q (Mother Tincture)">Q (Mother Tincture)</option>
                      <option value="Bio-combination">Bio-combination</option>
                    </select>
                    <select
                      {...register(`medicines.${idx}.form`)}
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-xs dark:bg-gray-900 dark:text-white h-[34px]"
                    >
                      <option value="Globules / Pills (Size 30)">Globules / Pills (Size 30)</option>
                      <option value="Liquid Dilution Drops">Liquid Dilution Drops</option>
                      <option value="External Ointment">External Ointment</option>
                      <option value="Trituration Powder">Trituration Powder</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <input
                        type="text"
                        maxLength={FIELD_LIMITS.DOSAGE_MAX}
                        placeholder="Dosage (e.g. 4 pills morning & night)"
                        {...register(`medicines.${idx}.dosage`, {
                          required: VALIDATION_ERRORS.REQUIRED_DOSAGE,
                          maxLength: {
                            value: FIELD_LIMITS.DOSAGE_MAX,
                            message: VALIDATION_ERRORS.DOSAGE_MAX,
                          },
                        })}
                        className={`w-full px-3 py-2 rounded-lg border ${
                          rowErrors.dosage
                            ? "border-rose-400"
                            : "border-gray-200 dark:border-gray-700"
                        } text-xs dark:bg-gray-900 dark:text-white`}
                      />
                      <FieldError message={rowErrors.dosage?.message} />
                    </div>
                    <div className="flex items-start gap-2">
                      <input
                        type="text"
                        maxLength={FIELD_LIMITS.CONDITION_MAX}
                        placeholder="Special instructions (e.g. empty stomach)"
                        {...register(`medicines.${idx}.instructions`)}
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-xs dark:bg-gray-900 dark:text-white"
                      />
                      {fields.length > 1 && (
                        <button
                          type="button"
                          onClick={() => remove(idx)}
                          className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition shrink-0"
                        >
                          <FiTrash2 />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Dietary Restrictions */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">
            Homeopathic Dietary Precautions & Restrictions
          </label>
          <textarea
            rows={2}
            maxLength={FIELD_LIMITS.NOTES_MAX}
            {...register("dietRules", {
              maxLength: {
                value: FIELD_LIMITS.NOTES_MAX,
                message: VALIDATION_ERRORS.NOTES_MAX,
              },
            })}
            className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 text-xs bg-white dark:bg-gray-800 dark:text-white outline-none"
          />
          <FieldError message={errors.dietRules?.message} />
        </div>

        {/* Follow-up Date */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">
            Suggested Next Follow-up Date
          </label>
          <input
            type="date"
            {...register("followUpDate", {
              required: "Suggested follow-up date is required",
            })}
            className={`w-full sm:w-60 px-4 py-2 rounded-xl border ${
              errors.followUpDate ? "border-rose-400" : "border-gray-200 dark:border-gray-700"
            } text-xs bg-white dark:bg-gray-800 dark:text-white outline-none`}
          />
          <FieldError message={errors.followUpDate?.message} />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-full border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || addMutation.isPending}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition disabled:opacity-50"
          >
            <FiSend />
            {isSubmitting || addMutation.isPending ? "Generating..." : "Issue & Send to Patient"}
          </button>
        </div>
      </form>
    </Modal>
  );
});

PrescriptionPadModal.displayName = "PrescriptionPadModal";
