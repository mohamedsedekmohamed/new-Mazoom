export interface MobileCodeLike {
  code?: string | number | null;
  ar_country_name?: string | null;
  country_code?: string | null;
}

export interface MobileCodeOption {
  label: string;
  value: string;
}

/**
 * One dropdown option per dialing code. Several countries share a code
 * (+1: USA and Canada), and two options with the same value break React's
 * list keys, so their names are joined into one label.
 */
export function mobileCodeOptions(
  list: readonly MobileCodeLike[] | null | undefined,
  format: (names: string, code: string) => string = (names, code) => `${names} (${code})`
): MobileCodeOption[] {
  const byCode = new Map<string, string[]>();
  for (const c of list ?? []) {
    const code = String(c.code ?? "").trim();
    if (!code) continue;
    const names = byCode.get(code) ?? [];
    const name = (c.ar_country_name || c.country_code || "").trim();
    if (name && !names.includes(name)) names.push(name);
    byCode.set(code, names);
  }
  return [...byCode].map(([code, names]) => ({
    value: code,
    label: names.length ? format(names.join(" / "), code) : code,
  }));
}
