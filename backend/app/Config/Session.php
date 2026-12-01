<?php
namespace Config;

use App\Libraries\AdminSession;
use CodeIgniter\Config\BaseConfig;
use CodeIgniter\Session\Handlers\FileHandler;

class Session extends BaseConfig
{
    public string $driver = FileHandler::class;
    public string $cookieName = 'housenest_session';
    public int $expiration = AdminSession::IDLE_SECONDS;
    public string $savePath = WRITEPATH . 'session';
    public bool $matchIP = false;
    // Renew the cookie on requests without invalidating concurrent requests/tabs.
    // IDs still rotate explicitly at sign-in and after password changes.
    public int $timeToUpdate = 0;
    public bool $regenerateDestroy = true;
}
