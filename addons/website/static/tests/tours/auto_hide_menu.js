import { animationFrame } from "@odoo/hoot-dom";
import { registerWebsitePreviewTour } from "@website/js/tours/tour_utils";

registerWebsitePreviewTour(
    "website_auto_hide_menu",
    {
        edition: true,
        url: "/",
    },
    () => [
        {
            content: "Check that the navbar items dropdown isn't first",
            trigger: ":iframe nav #top_menu :not(.o_extra_menu_items:first-child)",
        },
        {
            content: "Click on the navbar",
            trigger: ":iframe nav",
            run: "click",
        },
        {
            content: "Change content width",
            trigger: ".hb-row[data-label='Content Width'] .o-hb-btn[title='Small']",
            run: "click",
        },
        {
            content: "Ensure that all the navbar links have been hidden in the dropdown",
            trigger: ":iframe nav #top_menu .o_extra_menu_items:first-child",
        },
        {
            content: "Reset content width",
            trigger: ".hb-row[data-label='Content Width'] .o-hb-btn[title='Regular']",
            run: "click",
        },
        {
            content: "Go to the Theme Tab",
            trigger: ".o-website-builder_sidebar .o-snippets-tabs data-name='theme'",
            run: "click",
        },
        {
            content: "Check that page layout also changes the navbar",
            trigger: ".hb-row[data-label='Page Layout'] .o-dropdown",
            async run() {
                const navbar = document.querySelector("#o_main_nav ul[role='menu']");
                const navbarChildren = navbar.children.length;
                this.anchor.click();
                document
                    .querySelector(".o-hb-select-dropdown-item [data-action-value='boxed']")
                    .click();
                await animationFrame();
                if (navbar.children.length !== navbarChildren) {
                    throw new Error("Navbar layout should change");
                }
            },
        },
    ]
);
