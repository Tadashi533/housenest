<?php

namespace App\Controllers;

use App\Libraries\AdminSession;

class Auth extends ApiController
{
    public function login()
    {
        $payload = $this->jsonInput();
        if ($payload === null || !is_string($payload['email'] ?? null) || !is_string($payload['password'] ?? null)) {
            return $this->failValidationErrors('Enter your email and password.');
        }
        $email = strtolower(trim($payload['email']));
        $password = $payload['password'];
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 160 || $password === '' || strlen($password) > 4096) {
            return $this->failValidationErrors('Enter your email and password.');
        }
        $throttler = service('throttler');
        $key = 'housenest-admin-' . hash('sha256', $this->request->getIPAddress() . $email);
        if (!$throttler->check($key, 5, 900)) {
            return $this->failTooManyRequests('Too many attempts. Please try again later.');
        }
        $user = db_connect()->table('admin_users')->where('user_email', $email)->where('user_active', 1)->get()->getRowArray();
        if (!$user || !password_verify($password, $user['user_password_hash'])) {
            return $this->failUnauthorized('That email and password do not match.');
        }
        $adminSession = new AdminSession();
        $adminSession->start((int) $user['user_id'], $user['user_email'], (int) $user['user_session_version']);
        return $this->respond(['user' => $this->publicUser($user), 'session' => $adminSession->info()]);
    }

    public function me()
    {
        if (!session()->get('admin_id')) {
            return $this->failUnauthorized('Please sign in to continue.');
        }
        $user = db_connect()->table('admin_users')->where('user_id', (int) session('admin_id'))->where('user_active', 1)->get()->getRowArray();
        if (!$user) {
            (new AdminSession())->end();
            return $this->failUnauthorized('Please sign in to continue.');
        }
        return $this->respond(['user' => $this->publicUser($user), 'session' => (new AdminSession())->info()]);
    }

    public function activity()
    {
        return $this->me();
    }

    private function publicUser(array $user): array
    {
        return [
            'id' => (int) $user['user_id'],
            'name' => $user['user_name'] ?? '',
            'email' => $user['user_email'],
            'phone' => $user['user_phone'] ?? '',
        ];
    }

    public function saveProfile()
    {
        $input = $this->jsonInput();
        if (!is_array($input) || !is_string($input['name'] ?? null) || !is_string($input['email'] ?? null) || !is_string($input['phone'] ?? '')) {
            return $this->failValidationErrors('Please review your profile details.');
        }
        $name = trim($input['name']);
        $email = strtolower(trim($input['email']));
        $phone = trim($input['phone'] ?? '');
        if (mb_strlen($name) < 2 || mb_strlen($name) > 120 || strlen($email) > 160 || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($phone) > 45 || ($phone !== '' && !preg_match('/^[+0-9() .-]+$/', $phone))) {
            return $this->failValidationErrors('Please enter a valid name, email and phone number.');
        }
        $db = db_connect();
        $id = (int) session('admin_id');
        $user = $db->table('admin_users')->where('user_id', $id)->where('user_active', 1)->get()->getRowArray();
        if (!$user) {
            return $this->failUnauthorized('Please sign in to continue.');
        }
        if ($email !== $user['user_email'] && (!is_string($input['currentPassword'] ?? null) || !password_verify($input['currentPassword'], $user['user_password_hash']))) {
            return $this->failValidationErrors('Enter your current password to change your email address.');
        }
        if ($db->table('admin_users')->where('user_email', $email)->where('user_id !=', $id)->countAllResults()) {
            return $this->failValidationErrors('This email address is already in use.');
        }
        try {
            $saved = $db->table('admin_users')->where('user_id', $id)
                ->update(['user_name' => $name, 'user_email' => $email, 'user_phone' => $phone]);
        } catch (\CodeIgniter\Database\Exceptions\DatabaseException $error) {
            return $this->failValidationErrors('We could not save these details. Check whether the email address is already in use.');
        }
        if (!$saved) {
            return $this->failServerError('Your profile could not be saved. Please try again.');
        }
        session()->set('admin_email', $email);
        return $this->respond(['user' => ['id' => $id, 'name' => $name, 'email' => $email, 'phone' => $phone]]);
    }

    public function logout()
    {
        (new AdminSession())->end();
        return $this->respond(['ok' => true]);
    }

    public function password()
    {
        $input = $this->jsonInput();
        if ($input === null || !is_string($input['currentPassword'] ?? null)
            || !is_string($input['newPassword'] ?? null) || !is_string($input['confirmPassword'] ?? null)) {
            return $this->failValidationErrors('Please enter your current and new passwords.');
        }
        $current = $input['currentPassword'];
        $next = $input['newPassword'];
        $confirmation = $input['confirmPassword'];
        if (!hash_equals($next, $confirmation)) {
            return $this->failValidationErrors('The new passwords do not match.');
        }
        if (mb_strlen($next) < 12 || strlen($next) > 72 || str_contains($next, "\0")) {
            return $this->failValidationErrors('Use at least 12 characters and no more than 72 UTF-8 bytes.');
        }
        $db = db_connect();
        $user = $db->table('admin_users')->where('user_id', (int) session('admin_id'))->where('user_active', 1)->get()->getRowArray();
        if (!$user || !password_verify($current, $user['user_password_hash'])) {
            return $this->failUnauthorized('Your current password is incorrect.');
        }
        if (hash_equals($current, $next)) {
            return $this->failValidationErrors('Choose a password different from your current password.');
        }
        $version = (int) $user['user_session_version'] + 1;
        $saved = $db->table('admin_users')->where('user_id', $user['user_id'])
            ->where('user_session_version', $user['user_session_version'])
            ->update([
                'user_password_hash' => password_hash($next, PASSWORD_DEFAULT),
                'user_session_version' => $version,
            ]);
        if (!$saved || $db->affectedRows() !== 1) {
            return $this->failServerError('Your password could not be saved. Please try again.');
        }
        session()->set('admin_session_version', $version);
        session()->regenerate(true);
        return $this->respond(['ok' => true]);
    }
}
