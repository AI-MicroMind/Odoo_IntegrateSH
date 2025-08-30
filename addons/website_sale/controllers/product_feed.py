# Part of Odoo. See LICENSE file for full copyright and licensing details.

from psycopg2.errors import LockNotAvailable
from werkzeug.exceptions import NotFound, Forbidden, ServiceUnavailable

from odoo.fields import Domain
from odoo.http import Controller, request, route
from odoo.tools import consteq, SQL, urls

class ProductFeed(Controller):

    @route(
        '/gmc.xml',
        type='http',
        auth='public',
        website=True,
        sitemap=False,
    )
    def gmc_feed(self, feed_id='', access_token=''):
        """Generate a Google Merchant Center (GMC) feed/data source.

        TODO: rewrite

        - The feed adapts to the context lang; product titles, descriptions, etc.
        - By default, it uses the connected user's pricelist. A specific pricelist can be selected
          by including its name or part in the URL. E.g., /gmc-christmas.xml or /gmc-christ.xml will
          force the "christmas" pricelist as well as the pricelist's currency.
          Note: All the product link will also force the pricelist to ensure the feed's
          prices corresponds to the website's prices.

        :param str pricelist_name_ilike: The name of the pricelist to use for the feed.
        :return: The rendered GMC data source in XML.
        :rtype: str
        """
        # TODO: add comment, their is already a sql constraint on the website for the ecommerce access
        if not request.website.enabled_gmc_src:
            raise NotFound()

        feed = self._check_feed_access(feed_id, access_token)
        # TODO: I need to think about what happens if a user decides "why not swap website domain?"
        assert feed.website_id == request.website

        feed_xml = feed._render_gmc_feed()
        return request.make_response(feed_xml, [('Content-Type', 'application/xml;charset=utf-8')])

    def _check_feed_access(self, feed_id, access_token):
        """Validate the feed ID and access token, then lock the feed for the duration of the
        current transaction to prevent concurrent access.

        :param str feed_id: The ID of the feed to validate.
        :param str access_token: The access token associated with the feed.
        :raises ValueError: If the feed ID cannot be converted to an integer.
        :raises ValueError: If the feed ID does not match any existing feed.
        :raises Forbidden: If the provided access token does not match the feed's access token.
        :raises ServiceUnavailable: If the feed is already being accessed by another request.
        :return: The feed record if access is successfully validated.
        :rtype: product.feed
        """
        feed_id = int(feed_id)
        feed = request.env['product.feed'].browse().exists().ensure_one()
        if not consteq(feed.access_token, access_token):
            raise Forbidden()
        try:
            request.env.cr.execute(SQL(
                '''
                SELECT 1
                  FROM product_feed
                 WHERE id = %(feed_id)s
                   FOR NO KEY UPDATE NOWAIT
                ''',
                feed_id=feed_id,
            ))
        except LockNotAvailable:
            raise ServiceUnavailable(retry_after=3600)  # 1h

        return feed
