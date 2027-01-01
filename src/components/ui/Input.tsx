"use client";

import React from "react";
import { cn } from "@/utils/helpers";

interface BaseFieldProps {
  label?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  containerClassName?: string;
}

type InputProps = BaseFieldProps & React.InputHTMLAttributes<HTMLInputElement>;

export const Input: React.FC<InputProps> = ({
  label,
  error,
  helperText,
  required,
  containerClassName,
  className,
  id,
  ...rest
}) => {
  const inputId = id || rest.name;

  return (
    <div className={cn("space-y-1.5", containerClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-semibold text-slate-700 dark:text-slate-200"
        >
          {label}
          {required && <span className="text-red-500 mx-1">*</span>}
        </label>
      )}
      <input
        id={inputId}
        required={required}
        className={cn(
          // Fixed height shared with <Select>: a native <select> sizes itself from the font's own line height
          // (tall for Cairo), so padding alone leaves the two fields at different heights.
          "w-full h-11 px-4 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 border text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 ring-primary focus:border-transparent transition-all duration-200",
          error
            ? "border-red-400 dark:border-red-500"
            : "border-slate-200 dark:border-slate-700",
          className
        )}
        {...rest}
      />
      {error && <p className="text-xs text-red-500 font-medium">{error}</p>}
      {!error && helperText && (
        <p className="text-xs text-slate-400">{helperText}</p>
      )}
    </div>
  );
};

type TextareaProps = BaseFieldProps & React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea: React.FC<TextareaProps> = ({
  label,
  error,
  helperText,
  required,
  containerClassName,
  className,
  id,
  rows = 4,
  ...rest
}) => {
  const inputId = id || rest.name;

  return (
    <div className={cn("space-y-1.5", containerClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-semibold text-slate-700 dark:text-slate-200"
        >
          {label}
          {required && <span className="text-red-500 mx-1">*</span>}
        </label>
      )}
      <textarea
        id={inputId}
        rows={rows}
        required={required}
        className={cn(
          "w-full px-4 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 border text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 ring-primary focus:border-transparent transition-all duration-200",
          error
            ? "border-red-400 dark:border-red-500"
            : "border-slate-200 dark:border-slate-700",
          className
        )}
        {...rest}
      />
      {error && <p className="text-xs text-red-500 font-medium">{error}</p>}
      {!error && helperText && (
        <p className="text-xs text-slate-400">{helperText}</p>
      )}
    </div>
  );
};

interface SelectProps extends BaseFieldProps, React.SelectHTMLAttributes<HTMLSelectElement> {
  options: Array<{ label: string; value: string | number }>;
  placeholder?: string;
}

export const Select: React.FC<SelectProps> = ({
  label,
  error,
  helperText,
  required,
  options,
  placeholder,
  containerClassName,
  className,
  id,
  ...rest
}) => {
  const selectId = id || rest.name;

  return (
    <div className={cn("space-y-1.5", containerClassName)}>
      {label && (
        <label
          htmlFor={selectId}
          className="block text-sm font-semibold text-slate-700 dark:text-slate-200"
        >
          {label}
          {required && <span className="text-red-500 mx-1">*</span>}
        </label>
      )}
      <select
        id={selectId}
        required={required}
        className={cn(
          "w-full h-11 px-4 py-0 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 border text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 ring-primary focus:border-transparent transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed",
          error
            ? "border-red-400 dark:border-red-500"
            : "border-slate-200 dark:border-slate-700",
          className
        )}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt, i) => (
          // the index keeps keys unique even if two options share a value
          <option key={`${String(opt.value)}-${i}`} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p className="text-xs text-red-500 font-medium">{error}</p>}
      {!error && helperText && (
        <p className="text-xs text-slate-400">{helperText}</p>
      )}
    </div>
  );
};
