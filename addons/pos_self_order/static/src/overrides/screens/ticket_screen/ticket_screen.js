import { TicketScreen } from "@point_of_sale/app/screens/ticket_screen/ticket_screen";
import { patch } from "@web/core/utils/patch";

patch(TicketScreen.prototype, {
    async _setOrder(order) {
        if (
            (order.pos_reference.includes("Self-Order") || order.pos_reference.includes("Kiosk")) &&
            !order.online_payment_method_id
        ) {
            order.updateLastOrderChange();
        }
        await super._setOrder(...arguments);
    },
});
