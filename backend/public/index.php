<?php

use CodeIgniter\Boot;
use Config\Paths;

if (version_compare(PHP_VERSION, '8.2', '<')) {
    http_response_code(503);
    exit('PHP 8.2 or newer is required. Current version: ' . PHP_VERSION);
}

define('FCPATH', __DIR__ . DIRECTORY_SEPARATOR);
chdir(FCPATH);

require FCPATH . '../app/Config/Paths.php';

$paths = new Paths();

if (!is_file($paths->systemDirectory . '/Boot.php')) {
    http_response_code(503);
    exit('The backend is not installed. Run composer install in the backend directory.');
}

require $paths->systemDirectory . '/Boot.php';

exit(Boot::bootWeb($paths));
