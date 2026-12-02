import { describe, expect, test } from "vitest";
import i18next from "@/i18n";

describe("numberOfViews", () => {
  // `count` picks the plural form; `viewCount` is the compact text shown.
  test("is singular for one view", () => {
    expect(i18next.t("numberOfViews", { count: 1, viewCount: "1" })).toBe(
      "1 view"
    );
  });

  test("is plural otherwise, whatever the compact text reads", () => {
    expect(i18next.t("numberOfViews", { count: 4, viewCount: "4" })).toBe(
      "4 views"
    );
    expect(
      i18next.t("numberOfViews", { count: 1_200, viewCount: "1.2K" })
    ).toBe("1.2K views");
  });
});
