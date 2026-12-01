<?php
define('FCPATH', dirname(__DIR__) . '/public/');
define('ENVIRONMENT', 'production');
require FCPATH . '../app/Config/Paths.php';
$paths = new Config\Paths();
require $paths->systemDirectory . '/Boot.php';
CodeIgniter\Boot::bootConsole($paths);
set_exception_handler(static function (\Throwable $error): void { fwrite(STDERR, 'FAIL ' . $error->getMessage() . PHP_EOL); exit(1); });

// Only used with the private session created by the HTTP regression check.
if (in_array('--age-session', $argv, true)) {
    $input = json_decode(stream_get_contents(STDIN), true, 512, JSON_THROW_ON_ERROR);
    if (!preg_match('/^[a-f0-9]{32}$/', $input['id'] ?? '') || !in_array($input['seconds'] ?? null, [600, 7201, 10800], true)) {
        throw new RuntimeException('Invalid session test fixture.');
    }
    $config = config('Session');
    if ($config->matchIP) throw new RuntimeException('This fixture helper requires the local matchIP=false configuration.');
    $directory = realpath($config->savePath);
    if (!$directory) throw new RuntimeException('Session directory missing.');
    $file = fopen($directory . DIRECTORY_SEPARATOR . $config->cookieName . $input['id'], 'r+');
    if (!$file || !flock($file, LOCK_EX)) throw new RuntimeException('Cannot lock the test session.');
    try {
        $contents = stream_get_contents($file);
        if (!str_contains($contents, 'admin_id|i:')) throw new RuntimeException('The fixture is not a signed-in session.');
        $contents = preg_replace('/admin_last_activity\|i:\d+;/', 'admin_last_activity|i:' . (time() - $input['seconds']) . ';', $contents, 1, $count);
        if ($count !== 1) throw new RuntimeException('The fixture is missing its activity timestamp.');
        $contents = preg_replace('/__ci_last_regenerate\|i:\d+;/', '__ci_last_regenerate|i:' . (time() - 600) . ';', $contents);
        rewind($file); ftruncate($file, 0); fwrite($file, $contents); fflush($file);
    } finally { flock($file, LOCK_UN); fclose($file); }
    echo 'Session test clock adjusted.' . PHP_EOL;
    exit(0);
}

class SessionFixture extends CodeIgniter\Session\Session
{
    public int $rotations = 0;
    public int $destroyed = 0;
    public function __construct() { $_SESSION = []; }
    public function regenerate(bool $destroy = false) { if (!$destroy) throw new RuntimeException('Sign-in must rotate securely.'); $this->rotations++; }
    public function destroy() { $this->destroyed++; $_SESSION = []; }
}
$assert = static function (bool $condition, string $message): void { if (!$condition) throw new RuntimeException($message); };
$session = new SessionFixture();
$now = 2000000000;
$policy = new App\Libraries\AdminSession($session, static function () use (&$now): int { return $now; });
$policy->start(1, 'session-check@example.invalid');
$assert($session->rotations === 1, 'Sign-in did not rotate the session ID.');
$assert($policy->info()['idleTimeout'] === 10800, 'Timeout is not three hours.');
$now += 7201;
$assert($policy->touch(), 'An active session expired at the old two-hour limit.');
for ($i = 0; $i < 12; $i++) { $now += 1800; $assert($policy->touch(), 'Activity did not extend the session.'); }
$assert($session->rotations === 1, 'Ordinary activity unexpectedly rotated the session.');
echo 'PASS active sessions survive the old two-hour limit and six hours of continued activity' . PHP_EOL;
$now += 10799;
$assert($policy->touch(), 'Session expired before three idle hours.');
$now += 10800;
$assert(!$policy->touch() && !$session->get('admin_id') && $session->destroyed === 1, 'Idle session was not destroyed at three hours.');
echo 'PASS exact three-hour expiry removes authentication; no earlier expiry' . PHP_EOL;
$session->set(['admin_id' => 1, 'admin_email' => 'session-check@example.invalid']);
$assert($policy->touch(), 'Upgrade logged out a legacy session.');
$assert($policy->info()['expiresAt'] === ($now + 10800) * 1000, 'Rolling expiry is incorrect.');
$policy->end();
$assert(!$policy->touch(), 'Explicit logout left authentication available.');
$config = config('Session');
$assert($config->expiration === 10800 && $config->timeToUpdate === 0 && $config->regenerateDestroy, 'Cookie/session configuration does not match the policy.');
echo 'PASS legacy-session upgrade, manual logout and cookie/session configuration' . PHP_EOL;
