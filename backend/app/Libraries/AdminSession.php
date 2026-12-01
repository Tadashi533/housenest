<?php

namespace App\Libraries;

use CodeIgniter\Session\SessionInterface;

class AdminSession
{
    public const IDLE_SECONDS = 10800;
    private SessionInterface $session;
    private \Closure $clock;

    public function __construct(?SessionInterface $session = null, ?callable $clock = null)
    {
        $this->session = $session ?? session();
        $this->clock = \Closure::fromCallable($clock ?? 'time');
    }

    public function start(int $id, string $email, int $version = 1): void
    {
        $this->session->regenerate(true);
        $this->session->set([
            'admin_id' => $id,
            'admin_email' => $email,
            'admin_session_version' => $version,
            'admin_last_activity' => ($this->clock)(),
        ]);
    }

    public function touch(): bool
    {
        if (!$this->session->get('admin_id')) {
            return false;
        }
        $now = ($this->clock)();
        $lastActivity = (int) $this->session->get('admin_last_activity');
        if ($lastActivity > 0 && $now - $lastActivity >= self::IDLE_SECONDS) {
            $this->end();
            return false;
        }
        // Existing signed-in sessions receive the policy without an upgrade logout.
        $this->session->set('admin_last_activity', $now);
        return true;
    }

    public function info(): array
    {
        return [
            'idleTimeout' => self::IDLE_SECONDS,
            'expiresAt' => ((int) $this->session->get('admin_last_activity') + self::IDLE_SECONDS) * 1000,
        ];
    }

    public function end(): void
    {
        $this->session->remove(['admin_id', 'admin_email', 'admin_session_version', 'admin_last_activity']);
        $this->session->destroy();
    }
}
