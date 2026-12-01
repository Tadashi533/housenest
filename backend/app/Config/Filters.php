<?php

namespace Config;

use App\Filters\AdminAuth;
use CodeIgniter\Config\Filters as BaseFilters;
use CodeIgniter\Filters\CSRF;
use CodeIgniter\Filters\Cors;
use CodeIgniter\Filters\DebugToolbar;
use CodeIgniter\Filters\ForceHTTPS;
use CodeIgniter\Filters\Honeypot;
use CodeIgniter\Filters\InvalidChars;
use CodeIgniter\Filters\PageCache;
use CodeIgniter\Filters\PerformanceMetrics;
use CodeIgniter\Filters\SecureHeaders;

class Filters extends BaseFilters
{
    public array $aliases = [
        'csrf' => CSRF::class,
        'cors' => Cors::class,
        'toolbar' => DebugToolbar::class,
        'forcehttps' => ForceHTTPS::class,
        'honeypot' => Honeypot::class,
        'invalidchars' => InvalidChars::class,
        'pagecache' => PageCache::class,
        'performance' => PerformanceMetrics::class,
        'secureheaders' => SecureHeaders::class,
        'adminAuth' => AdminAuth::class,
    ];

    public array $required = [
        'before' => ['forcehttps', 'pagecache'],
        'after' => ['pagecache', 'performance'],
    ];

    public array $globals = [
        'before' => [],
        'after' => ['secureheaders'],
    ];

    public array $methods = [];
    public array $filters = [];
}
