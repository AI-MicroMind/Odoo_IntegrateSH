# -*- coding: utf-8 -*-
# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo import models


class StockMove(models.Model):
    _inherit = 'stock.move'

    def get_svl_without_landed_cost(self):
        res = super().get_svl_without_landed_cost()
        return res.filtered(lambda svl: not svl.stock_landed_cost_id)
