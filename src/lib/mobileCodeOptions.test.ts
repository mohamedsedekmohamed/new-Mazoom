import { describe, expect, it } from "vitest";
import { mobileCodeOptions } from "./mobileCodeOptions";

describe("mobileCodeOptions", () => {
  it("merges countries that share a code into one option", () => {
    const opts = mobileCodeOptions([
      { code: "+965", ar_country_name: "الكويت" },
      { code: "+1", ar_country_name: "أمريكا" },
      { code: "+1", ar_country_name: "كندا" },
    ]);
    expect(opts).toEqual([
      { value: "+965", label: "الكويت (+965)" },
      { value: "+1", label: "أمريكا / كندا (+1)" },
    ]);
    expect(new Set(opts.map((o) => o.value)).size).toBe(opts.length);
  });

  it("falls back to country_code, skips empty codes and repeated names, and takes a custom label", () => {
    const opts = mobileCodeOptions(
      [
        { code: " +20 ", ar_country_name: "", country_code: "EG" },
        { code: "+20", ar_country_name: "", country_code: "EG" },
        { code: "", ar_country_name: "بدون كود" },
        { code: "+44" },
      ],
      (names, code) => `${names} - ${code}`
    );
    expect(opts).toEqual([
      { value: "+20", label: "EG - +20" },
      { value: "+44", label: "+44" },
    ]);
    expect(mobileCodeOptions(undefined)).toEqual([]);
  });
});
