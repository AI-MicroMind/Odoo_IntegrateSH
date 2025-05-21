# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo.http import request, route, Controller


class ProductCatalogController(Controller):
    @route('/product/catalog/update_order_line_uom', auth='user', type='jsonrpc')
    def product_catalog_update_order_line_uom(self, res_model, order_id, product_id, quantity=0, **kwargs):
        order = request.env[res_model].browse(order_id)
        return order.with_company(order.company_id)._update_order_line_uom(
            product_id, quantity, **kwargs,
        )
