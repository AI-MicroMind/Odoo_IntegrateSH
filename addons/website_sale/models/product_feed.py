# Part of Odoo. See LICENSE file for full copyright and licensing details.

from urllib.parse import urlparse
import uuid

from odoo import api, fields, models
from odoo.fields import Domain
from odoo.tools import float_is_zero, float_round, urls

from odoo.addons.website_sale import const, utils

class ProductFeed(models.Model):
    _name = 'product.feed'

    name = fields.Char()
    website_id = fields.Many2one('website', required=True)
    pricelist_id = fields.Many2one(
        'product.pricelist',
        domain="[('website_id', 'in', (False, website_id))]",
    )
    lang_id = fields.Many2one(
        'res.lang',
        string="Language",
        # TODO: find default from company or context, or I don't know yet
        required=True,
        domain="[('website_ids', 'in', (website_id,))]"
    )
    product_category_ids = fields.Many2many('product.public.category', string="Categories")
    format = fields.Selection(
        selection=[
            ('gmc', "Google Merchant Center"),
        ],
        default='gmc',
        required=True,
    )
    access_token = fields.Char(
        default=lambda _: uuid.uuid4().hex,
        required=True,
        copy=False,
        readonly=True,
    )
    url = fields.Char(compute='_compute_url')

    @api.depends('format')
    def _compute_url(self):
        IrHttp = self.env['ir.http']
        for feed in self:
            match feed.format:
                case 'gmc' | _:
                    path = '/gmc.xml'

            feed.url = urls.urljoin(
                feed.website_id.get_base_url(),
                IrHttp._url_lang(
                    f'{path}?feed_id={feed.id}&access_token={feed.access_token}',
                    lang_code=feed.lang_id.code,
                ),
            )

    def _render_gmc_feed(self):
        self.ensure_one()
        # Force the language for the remainder of the rendering phase
        self = self.with_context(lang=self.lang_id.code)

        homepage_url = self.website_id.homepage_url or '/'
        website_homepage = self.website_id._get_website_pages(
            Domain([('url', '=', homepage_url), ('website_id', '!=', False)]), limit=1,
        )

        gmc_data = {
            'title': website_homepage.website_meta_title or self.website_id.name,
            'link': urls.urljoin(
                self.website_id.get_base_url(),
                self.env['ir.http']._url_lang(homepage_url, lang_code=self.lang_id.code),
            ),
            'description': website_homepage.website_meta_description or self.website_id,
            'items': self._prepare_gmc_items(),
        }

        return self.env['ir.ui.view'].sudo()._render_template(
            'website_sale.gmc_xml', gmc_data,
        )


    def _prepare_gmc_items(self):
        """Prepare Google Merchant Center items' fields.

        See Google's (https://support.google.com/merchants/answer/7052112) documentation for more
        information about each field.

        :return: a dictionary for each product in this recordset.
        :rtype: list[dict]
        """
        product_domain = Domain.AND([
            Domain('is_published', '=', True),
            Domain('type', 'in', ('consu', 'combo')),
            self.website_id.website_domain(),
        ])
        if self.product_category_ids:
            product_domain &= Domain('public_categ_ids', 'in', self.product_category_ids)

        products = self.env['product.product'].search(product_domain, limit=6000)

        base_url = self.website_id.get_base_url()
        def format_product_link(url_):
            url_ = urlparse(url_)._replace(query=f'pricelist={self.pricelist_id.id}').geturl()
            return urls.urljoin(
                base_url, self.env['ir.http']._url_lang(url_, lang_code=self.lang_id.code)
            )

        return {
            product: {
                'id': product.default_code or product.id,
                'title': product.with_context(display_default_code=False).display_name,
                'description': product.website_meta_description or product.description_sale,
                'link': format_product_link(product.website_url),
                **self._prepare_gmc_identifier(product),
                **self._prepare_gmc_image_links(product, base_url),
                **price_info,
                **self._prepare_gmc_stock_info(product),
                **self._prepare_gmc_additional_info(product),
            }
            for product in products
            if product._is_variant_possible()
            and (price_info := self._prepare_gmc_price_info(product))
        }

    def _prepare_gmc_identifier(self, product):
        """Prepare the product identifiers for Google Merchant Center.

        :return: The barcode of the product as GTIN
        :rtype: dict
        """
        if product.barcode:
            return {'gtin': product.barcode, 'identifier_exists': 'yes'}
        return {'identifier_exists': 'no'}

    def _prepare_gmc_image_links(self, product, base_url):
        """Prepare the product image links for Google Merchant Center.

        :return: The main product image link, and the extra images. No videos.
        :rtype: dict
        """
        return {
            # Don't send any image link if there isn't. Google does not allow placeholder
            'image_link': (
                urls.urljoin(base_url, product._get_image_1920_url()) if product.image_128 else ''
            ),
            # Supports up to 10 extra images
            'additional_image_link': [
                urls.urljoin(base_url, url) for url in product._get_extra_image_1920_urls()[:10]
            ],
        }

    def _prepare_gmc_price_info(self, product):
        """Prepare price-related information for Google Merchant Center.

        Note: If the product is flagged to prevent zero price sales, an empty dictionary is
        returned.

        :return: A dictionary containing:
            - Nothing if the product is "prevent zero price sale", or
            - List price
            - Sale price (if applicable)
            - Comparison prices (e.g., $100 / ml) if "Product Reference Price" is enabled
        :rtype: dict
        """
        price_context = product._get_product_price_context(
            product.product_template_attribute_value_ids
        )
        combination_info = product.with_context(
            **price_context,
        ).product_tmpl_id._get_additionnal_combination_info(
            product,
            quantity=1.0,
            uom=product.uom_id,
            website=self.website_id,
        )
        if combination_info['prevent_zero_price_sale']:
            return {}

        price_info = {
            'price': utils.gmc_format_price(
                combination_info['list_price'], combination_info['currency'],
            ),
        }
        # sales/promo/discount/etc.
        if combination_info['has_discounted_price']:
            price_info['sale_price'] = utils.gmc_format_price(
                combination_info['price'], combination_info['currency'],
            )
            start_date = combination_info['discount_start_date']
            end_date = combination_info['discount_end_date']
            if start_date and end_date:
                price_info['sale_price_effective_date'] = '/'.join(
                    map(utils.gmc_format_date, (start_date, end_date)),
                )

        # Note: Google only supports a restricted set of unit and computes the comparison prices
        # differently than Odoo.
        # Ex: product="Pack of wine (6 bottles)", price=$65.00, uom_name="Pack".
        #   - in odoo: base_unit_count=6.0, base_unit_name="750ml"
        #       => displayed: "$10.83 / 750ml"
        #   - in google: unit_pricing_measure="4500ml", unit_pricing_base_measure="750ml"
        #       => displayed: "$10.83 / 750ml"
        if (
            combination_info.get('base_unit_name')
            and product.base_unit_count
            and (match := const.GMC_BASE_MEASURE.match(
                combination_info['base_unit_name'].strip().lower()
            ))
        ):
            base_count, base_unit = match['base_count'] or '1', match['base_unit']
            count = product.base_unit_count * int(base_count)
            if (
                base_unit in const.GMC_SUPPORTED_UOM
                and not float_is_zero(count, precision_digits=2)
            ):
                price_info['unit_pricing_measure'] = (
                    f'{float_round(count, precision_digits=2)}{base_unit}'
                )
                price_info['unit_pricing_base_measure'] = f'{base_count}{base_unit}'

        return price_info

    def _prepare_gmc_stock_info(self, _product):
        """Intended to be overridden in stock."""
        return {'availability': 'in_stock'}

    def _prepare_gmc_additional_info(self, product):
        additional_info = {
            'product_detail': [
                (attr.attribute_id.name, attr.name)
                for attr in product.product_template_attribute_value_ids
            ],
            'is_bundle': 'yes' if product.type == 'combo' else 'no',
            'product_type': [
                category.replace('/', '>')  # google uses a different format
                for category in (
                    # up to 5 categories
                    product.public_categ_ids.sorted('sequence').mapped('display_name')[:5]
                )
            ],
            'custom_label': [
                (f'custom_label_{i}', tag_name)
                for i, tag_name in enumerate(
                    # supports up to 5 custom labels
                    product.all_product_tag_ids.sorted('sequence').mapped('name')[:5]
                )
            ],
        }

        # link variants together
        if len(product.product_tmpl_id.product_variant_ids) > 1:
            additional_info['item_group_id'] = product.product_tmpl_id.id

        return additional_info
