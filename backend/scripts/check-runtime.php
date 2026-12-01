<?php

exit(version_compare(PHP_VERSION, '8.2', '>=')
    && extension_loaded('intl')
    && extension_loaded('mbstring')
    && extension_loaded('mysqli')
    && extension_loaded('fileinfo') ? 0 : 1);
