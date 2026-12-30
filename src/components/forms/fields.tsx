'use client';

import { useId } from 'react';
import { cn } from '@/lib/utils';

const control =
  'w-full rounded-xl border border-line bg-white/[0.025] px-4 py-3 text-[0.9375rem] text-bone ' +
  'placeholder:text-muted-2 transition-[border-color,background-color] duration-300 ' +
  'hover:border-line-2 focus:border-accent/60 focus:bg-white/[0.045] focus:outline-none';

type FieldProps = {
  label: string;
  hint?: string;
  required?: boolean;
  children: (id: string) => React.ReactNode;
  className?: string;
};

/** Label + control + hint, wired together with a generated id. */
export function Field({ label, hint, required, children, className }: FieldProps) {
  const id = useId();
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className="text-[0.8125rem] font-medium text-bone">
        {label}
        {required && (
          <span aria-hidden className="ml-1 text-accent">
            *
          </span>
        )}
      </label>
      {children(id)}
      {hint && <p className="text-[0.75rem] text-muted-2">{hint}</p>}
    </div>
  );
}

export function Input(props: React.ComponentPropsWithoutRef<'input'>) {
  return <input {...props} className={cn(control, props.className)} />;
}

export function Textarea(props: React.ComponentPropsWithoutRef<'textarea'>) {
  return <textarea {...props} className={cn(control, 'min-h-36 resize-y', props.className)} />;
}

export function Select(props: React.ComponentPropsWithoutRef<'select'>) {
  return (
    <select
      {...props}
      className={cn(
        control,
        'appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%239aa4b8%27 stroke-width=%272%27%3E%3Cpath d=%27M6 9l6 6 6-6%27/%3E%3C/svg%3E")] bg-[length:1rem] bg-[right_1rem_center] bg-no-repeat pr-11',
        '[&>option]:bg-ink-3 [&>option]:text-bone',
        props.className,
      )}
    />
  );
}

/** Pill-style multi-select, implemented as real checkboxes for accessibility. */
export function CheckboxPills({
  name,
  options,
  legend,
}: {
  name: string;
  options: string[];
  legend: string;
}) {
  return (
    <fieldset>
      <legend className="text-[0.8125rem] font-medium text-bone">{legend}</legend>
      <div className="mt-3 flex flex-wrap gap-2.5">
        {options.map((option) => (
          <label
            key={option}
            className="group cursor-pointer select-none rounded-full border border-line bg-white/[0.02] px-4 py-2 text-[0.875rem] text-muted transition-colors duration-300 hover:border-line-2 has-checked:border-accent/50 has-checked:bg-accent/12 has-checked:text-bone has-focus-visible:outline has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
          >
            <input type="checkbox" name={name} value={option} className="sr-only" />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
