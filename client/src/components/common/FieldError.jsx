// src/components/common/FieldError.jsx
import React from "react";

/**
 * Displays a field-level validation message directly beneath a React Hook Form input.
 */
export const FieldError = ({ message }) => {
  if (!message) return null;
  return (
    <p role="alert" className="text-[11px] font-semibold text-rose-500 dark:text-rose-400 mt-1">
      {message}
    </p>
  );
};

export default FieldError;
