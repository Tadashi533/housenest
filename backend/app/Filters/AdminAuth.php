<?php

namespace App\Filters;

use App\Libraries\AdminSession;
use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
use Config\Services;

class AdminAuth implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $signedIn = (bool) session()->get('admin_id');
        if (!(new AdminSession())->touch()) {
            return Services::response()->setStatusCode(401)->setJSON([
                'code' => $signedIn ? 'SESSION_EXPIRED' : 'AUTH_REQUIRED',
                'error' => $signedIn ? 'Your session expired after 3 hours of inactivity. Please sign in again.' : 'Please sign in to continue.',
            ]);
        }

        $user = db_connect()->table('admin_users')
            ->select('user_id, user_session_version')->where('user_id', (int) session('admin_id'))
            ->where('user_active', 1)->get()->getRowArray();
        // Sessions created before versioning use the initial version until a password changes.
        $version = (int) (session('admin_session_version') ?? 1);
        if (!$user || $version !== (int) $user['user_session_version']) {
            (new AdminSession())->end();
            return Services::response()->setStatusCode(401)->setJSON([
                'code' => 'AUTH_REQUIRED',
                'error' => 'Your account access changed. Please sign in again.',
            ]);
        }

        return null;
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
    }
}
