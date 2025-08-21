<<<<<<< 3f034c6a655ccfdb13e7cde29d8320a3e760ab11
# Import just the command, the rest will get imported as needed
from .command import Command, main  # noqa: F401
||||||| 5b0a6e6b9008420e3562a5cb40b3f2626a8fdb9a
import logging
import sys
import os

import odoo

from .command import Command, main

from . import cloc
from . import upgrade_code
from . import deploy
from . import scaffold
from . import server
from . import shell
from . import start
from . import populate
from . import tsconfig
from . import neutralize
from . import obfuscate
from . import genproxytoken
from . import db
=======
import logging
import sys
import os

import odoo

from .command import Command, main

from . import cloc
from . import upgrade_code
from . import deploy
from . import scaffold
from . import server
from . import shell
from . import start
from . import populate
from . import tsconfig
from . import neutralize
from . import obfuscate
from . import genproxytoken
from . import db

COMMAND = None
>>>>>>> 41a7ec1d4b2b0deb356bc26493db659bcf18285b
