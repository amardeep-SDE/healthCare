// src/components/common/PhoneField.jsx
import React from "react";
import { Controller } from "react-hook-form";
import PhoneInputLib from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import { FieldError } from "./FieldError";
import { getPhoneRules } from "../../utils/formValidation";

const PhoneInput = PhoneInputLib?.default || PhoneInputLib;

/**
 * Controlled phone input backed by react-phone-input-2 + React Hook Form.
 * Automatically blocks non-numeric characters and validates 10-digit Indian / E.164 numbers.
 */
export const PhoneField = ({
  name = "phone",
  control,
  rules,
  error,
  disabled = false,
  placeholder = "+91 98765 43210",
  country = "in",
}) => {
  return (
    <div className={`clinic-phone-wrapper ${error ? "has-error" : ""}`}>
      <Controller
        name={name}
        control={control}
        rules={rules || getPhoneRules()}
        render={({ field: { onChange, onBlur, value } }) => (
          <PhoneInput
            country={country}
            preferredCountries={["in", "us", "gb", "ae"]}
            enableSearch
            countryCodeEditable={false}
            disabled={disabled}
            value={value || ""}
            onChange={(val) => onChange(val)}
            inputProps={{
              name,
              onBlur,
              maxLength: 18,
              placeholder,
              inputMode: "tel",
            }}
          />
        )}
      />
      <FieldError message={error} />
    </div>
  );
};

export default PhoneField;
