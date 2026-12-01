<?php

$root = __DIR__;
$problems = [];
$warnings = [];

$report = static function (bool $ok, string $label) use (&$problems): void {
    echo ($ok ? '[OK] ' : '[FAIL] ') . $label . PHP_EOL;
    if (!$ok) {
        $problems[] = $label;
    }
};

echo 'HouseNest backend diagnostics' . PHP_EOL;
echo 'PHP executable: ' . PHP_BINARY . PHP_EOL;
echo 'PHP version: ' . PHP_VERSION . PHP_EOL;

$report(version_compare(PHP_VERSION, '8.2', '>='), 'PHP version is 8.2 or newer');

foreach (['intl', 'mbstring', 'mysqli', 'fileinfo', 'json'] as $extension) {
    $report(extension_loaded($extension), 'PHP extension ' . $extension);
}

$report(is_file($root . '/vendor/codeigniter4/framework/system/Boot.php'), 'CodeIgniter framework installed');
$report(is_file($root . '/vendor/autoload.php'), 'Composer autoloader installed');
$report(is_file($root . '/.env'), 'Backend .env configured');

foreach (['writable/cache', 'writable/logs', 'writable/session', 'public/uploads'] as $directory) {
    $path = $root . '/' . $directory;
    $report(is_dir($path) && is_writable($path), $directory . ' is writable');
}

$envPath = $root . '/.env';
$env = is_file($envPath) ? (parse_ini_file($envPath, false, INI_SCANNER_RAW) ?: []) : [];

if (in_array('--db', $argv, true)) {
    if (!extension_loaded('mysqli')) {
        $report(false, 'MySQL is unavailable without the mysqli PHP extension');
    } else {
        $host = trim((string) ($env['database.default.hostname'] ?? '127.0.0.1'), " \t\r\n\"'");
        $user = trim((string) ($env['database.default.username'] ?? 'root'), " \t\r\n\"'");
        $password = trim((string) ($env['database.default.password'] ?? ''), " \t\r\n\"'");
        $name = trim((string) ($env['database.default.database'] ?? 'housenest'), " \t\r\n\"'");
        $port = (int) ($env['database.default.port'] ?? 3306);

        try {
            mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
            $db = new mysqli($host, $user, $password, $name, $port);
            $db->set_charset('utf8mb4');
            $report(true, 'Connected to MySQL database ' . $name);

            $tables = ['admin_users', 'agents', 'properties', 'property_images', 'property_features', 'enquiries', 'settings'];
            if (in_array('--analytics', $argv, true)) {
                $tables[] = 'site_visits';
            }
            foreach ($tables as $table) {
                $result = $db->query('SELECT COUNT(*) AS total FROM `' . $table . '`');
                $count = (int) $result->fetch_assoc()['total'];
                $report(true, $table . ' table present (' . $count . ' records)');
            }

            $statement = $db->prepare('SELECT user_password_hash FROM admin_users WHERE user_email = ? AND user_active = 1 LIMIT 1');
            $email = 'housenest@gmail.com';
            $statement->bind_param('s', $email);
            $statement->execute();
            $account = $statement->get_result()->fetch_assoc();
            $report(is_array($account), 'Initial admin account exists');
            if ($account) {
                $report(password_verify('AAA123', $account['user_password_hash']) || password_get_info($account['user_password_hash'])['algo'] !== null, 'Admin account has a valid stored password hash');
            }

            $db->close();
        } catch (Throwable $exception) {
            $report(false, 'MySQL check: ' . $exception->getMessage());
        }
    }
}

if ($problems !== []) {
    echo PHP_EOL . 'Resolve the FAIL items above before starting the API.' . PHP_EOL;
    echo 'If PHP extensions are missing on WAMP, run "php --ini" to locate the php.ini file used by CMD.' . PHP_EOL;
    exit(1);
}

echo PHP_EOL . 'Checks passed. Start the API with: php spark serve --host 127.0.0.1 --port 8080' . PHP_EOL;
