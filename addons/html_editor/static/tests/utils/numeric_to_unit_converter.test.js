import { convertNumericToUnit, getHtmlStyle } from "@html_editor/utils/formatting";
import { describe, expect, test } from "@odoo/hoot";

describe("NumericToUnitConverter", () => {
    test("displays the correct value (no floating point precision error)", () => {
        expect(convertNumericToUnit(1400, "ms", "s")).toBe(1.4);
        const htmlStyle = getHtmlStyle(document);
        for (let i = 1; i <= 64; i++) {
            expect(
                convertNumericToUnit(
                    convertNumericToUnit(i, "px", "rem", htmlStyle),
                    "rem",
                    "px",
                    htmlStyle
                )
            ).toBe(i);
        }
    });
});
