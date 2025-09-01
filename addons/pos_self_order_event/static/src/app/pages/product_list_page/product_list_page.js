import { patch } from "@web/core/utils/patch";
import { ProductListPage } from "@pos_self_order/app/pages/product_list_page/product_list_page";

patch(ProductListPage.prototype, {
    isEventProduct(product) {
        if (product._event_id) {
            return true;
        }
        return false;
    },
    totalTicketSeats(product) {
        const event = this.selfOrder.models["event.event"].get(product?._event_id);
        const eventTickets = event?.event_ticket_ids;
        if (
            !eventTickets?.length ||
            (!event.seats_limited && eventTickets?.some((ticket) => ticket.seats_max === 0))
        ) {
            return 0;
        }
        if (event.seats_limited && !event.seats_max) {
            return -1;
        }
        return eventTickets.reduce((acc, ticket) => acc + ticket.seats_available, 0) || -1;
    },
    eventProductImageUrl(product) {
        const event = this.selfOrder.models["event.event"].get(product._event_id);
        if (event.image_1024) {
            return `/web/image?model=event.event&id=${product._event_id}&field=image_1024`;
        }
        return `/pos_self_order_event/static/src/img/placeholder_thumbnail.png`;
    },
    selectProduct(product, target) {
        if (product._event_id) {
            this.router.navigate("event_product", { id: product._event_id });
            return;
        }
        return super.selectProduct(product, target);
    },
});
