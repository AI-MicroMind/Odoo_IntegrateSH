import { expect, test } from "@odoo/hoot";
import { waitFor } from "@odoo/hoot-dom";
import { contains } from "@web/../tests/web_test_helpers";
import {
    defineWebsiteModels,
    setupWebsiteBuilder,
    waitForEndOfOperation,
} from "../website_helpers";

defineWebsiteModels();

test("Change dynamic SVG colors", async () => {
    // TODO onRpc for the image
    await setupWebsiteBuilder("<img src='/html_editor/shape/image.svg?c1=%23000000'>", {
        styleContent: `
            :root {
                --o-color-1: #111111;
                --white: #FFFFFF;
            }`,
    });

    const svg = await waitFor(":iframe img");
    await contains(svg).click();
    const colorPreviewButton = await waitFor(
        "[data-label='Dynamic Colors'] button.o_we_color_preview"
    );
    await contains(colorPreviewButton).click();
    await contains(".o_colorpicker_section button[data-color='o-color-1']").click();
    await waitForEndOfOperation();
    expect(svg).toHaveAttribute("src", "/html_editor/shape/image.svg?c1=o-color-1");
    expect(colorPreviewButton).toHaveStyle({ backgroundColor: "rgb(17, 17, 17)" });

    await contains(colorPreviewButton).click();
    await contains(".o_color_section button[data-color='#FF0000']").click();
    await waitForEndOfOperation();
    expect(svg).toHaveAttribute("src", "/html_editor/shape/image.svg?c1=%23FF0000");
    expect(colorPreviewButton).toHaveStyle({ backgroundColor: "rgb(255, 0, 0)" });

    await contains(colorPreviewButton).click();
    await contains(".o_font_color_selector .btn-tab:not(.active)").click();
    await contains(".o_colorpicker_section button[data-color='white']").click();
    await waitForEndOfOperation();
    expect(svg).toHaveAttribute("src", "/html_editor/shape/image.svg?c1=%23FFFFFF");
    expect(colorPreviewButton).toHaveStyle({ backgroundColor: "rgb(255, 255, 255)" });
});
