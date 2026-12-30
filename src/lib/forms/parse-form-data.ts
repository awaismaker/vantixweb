/**
 * Collapses a FormData into a plain object, matching what the previous
 * client-side `fetch`-based submission used to build by hand: a field posted
 * once becomes a string, a field posted more than once (a checkbox group,
 * e.g. `services`) becomes a string array.
 */
export function formDataToObject(formData: FormData): Record<string, string | string[]> {
  const result: Record<string, string | string[]> = {};

  for (const key of new Set(formData.keys())) {
    const values = formData.getAll(key).map(String);
    result[key] = values.length > 1 ? values : (values[0] ?? '');
  }

  return result;
}
