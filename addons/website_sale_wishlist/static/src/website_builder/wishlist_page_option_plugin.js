
import { Plugin } from "@html_editor/plugin";
import { BuilderAction } from "@html_builder/core/builder_action";
import { rpc } from "@web/core/network/rpc";
import { _t } from "@web/core/l10n/translation";
import { registry } from "@web/core/registry";

class WishlistPageOptionPlugin extends Plugin {
    static id = "wishlistPageOption";
    resources = {
        builder_options: [
            {
                template: "website_sale_wishlist.WishlistPageOption",
                selector: "#o_comparelist_table",
                editableOnly: false,
                title: _t("Wishlist Page"),
                groups: ["website.group_website_designer"],
            },
        ],
        builder_actions: { WishlistGridColumnsAction, WishlistMobileColumnsAction, WishlistSetGapAction },
    };
}

class WishlistGridColumnsAction extends BuilderAction {
    static id = "wishlistGridColumns";

    isApplied({ editingElement, value }) {
        const current = parseInt(editingElement?.dataset?.wishlist_grid_columns, 10) || 5;
        return current === value;
    }
    getValue({ editingElement }) {
        return parseInt(editingElement?.dataset?.wishlist_grid_columns, 10) || 5;
    }
    async apply({ editingElement, value }) {
        if (!editingElement) return;
        editingElement.dataset.wishlist_grid_columns = value;
        await rpc("/shop/config/website", {
            wishlist_grid_columns: value,
        });
    }
}

class WishlistMobileColumnsAction extends BuilderAction {
    static id = "wishlistMobileColumns";

    isApplied({ editingElement, value }) {
        const current = parseInt(editingElement?.dataset?.wishlist_mobile_columns, 10) || 2;
        return current === value;
    }
    getValue({ editingElement }) {
        return parseInt(editingElement?.dataset?.wishlist_mobile_columns, 10) || 2;
    }
    async apply({ editingElement, value }) {
        if (!editingElement) return;
        editingElement.dataset.wishlist_mobile_columns = value;
        await rpc("/shop/config/website", {
            wishlist_mobile_columns: value,
        });
    }
}

class WishlistSetGapAction extends BuilderAction {
    static id = "wishlistSetGap";

    isApplied() {
        return true;
    }

    getValue({ editingElement }) {
        return editingElement?.style.getPropertyValue("--o-wsale-wishlist-grid-gap");
    }

    async apply({ editingElement, value }) {
        if (!editingElement) return;
        editingElement.style.setProperty("--o-wsale-wishlist-grid-gap", value);
        editingElement.style.setProperty("--o-wsale-products-grid-gap", value);

        if (this._saveTimeout) {
            clearTimeout(this._saveTimeout);
        }

        this._saveTimeout = setTimeout(async () => {
            await rpc("/shop/config/website", { wishlist_gap: value });
        }, 100);
    }

    setPanel(panel) {
        this.panel = panel;
    }
}

registry
    .category("website-plugins")
    .add(WishlistPageOptionPlugin.id, WishlistPageOptionPlugin);
