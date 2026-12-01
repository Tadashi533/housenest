<?php

namespace App\Controllers;

use App\Models\PropertyModel;

class PublicApi extends ApiController
{
    public function health()
    {
        try {
            db_connect()->query('SELECT 1');
            return $this->respond(['ok' => true]);
        } catch (\Throwable $error) {
            log_message('error', 'Database health check failed: ' . $error->getMessage());
            return $this->failServerError('Database is not available.');
        }
    }

    public function properties()
    {
        return $this->respond(['items' => (new PropertyModel())->catalog()]);
    }

    public function property(string $slug)
    {
        $items = (new PropertyModel())->catalog(true, $slug);
        if ($items) {
            return $this->respond(['item' => $items[0]]);
        }
        return $this->failNotFound('This property is no longer available.');
    }

    public function settings()
    {
        $rows = db_connect()->table('settings')->get()->getResultArray();
        $settings = [];
        foreach ($rows as $row) {
            $settings[$row['setting_key']] = $row['setting_value'];
        }
        return $this->respond(['settings' => $settings]);
    }

    public function visit()
    {
        $input = $this->jsonInput();
        $visitor = is_array($input) ? ($input['visitorId'] ?? '') : '';
        $path = is_array($input) ? ($input['path'] ?? '') : '';
        if (!is_string($visitor) || !preg_match('/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i', $visitor)
            || !is_string($path) || strlen($path) > 255
            || !preg_match('~^/(?:about|contact|buying-guide|sell|saved|compare|cart|orders|checkout(?:/success)?|properties(?:/[a-z0-9]+(?:-[a-z0-9]+)*)?)?$~', $path)) {
            return $this->failValidationErrors('Invalid visit.');
        }
        if ($this->request->getUserAgent()->isRobot()) {
            return $this->respond(['ok' => true]);
        }
        $hash = hash('sha256', strtolower($visitor));
        if (!service('throttler')->check('housenest-visits-' . $hash, 120, 60)) {
            return $this->failTooManyRequests('Please try again later.');
        }
        db_connect()->query('INSERT INTO site_visits (visitor_hash, visit_path, visit_day, page_views, last_seen_at) VALUES (?, ?, ?, 1, ?) ON DUPLICATE KEY UPDATE page_views = page_views + 1, last_seen_at = VALUES(last_seen_at)', [$hash, $path, date('Y-m-d'), date('Y-m-d H:i:s')]);
        return $this->respond(['ok' => true]);
    }

    public function enquiry()
    {
        $input = $this->jsonInput();
        if (!is_array($input) || !empty($input['website'])) {
            return $this->failValidationErrors('Please check the form and try again.');
        }
        foreach (['kind', 'name', 'email', 'phone', 'subject', 'message', 'propertyId', 'preferredDate', 'funding', 'requestId'] as $field) {
            if (isset($input[$field]) && !is_string($input[$field])) {
                return $this->failValidationErrors('Please check the form fields.');
            }
        }
        $kind = trim((string) ($input['kind'] ?? ''));
        $name = trim((string) ($input['name'] ?? ''));
        $email = trim((string) ($input['email'] ?? ''));
        $phone = trim((string) ($input['phone'] ?? ''));
        $subject = trim((string) ($input['subject'] ?? ''));
        $message = trim((string) ($input['message'] ?? ''));
        $slug = trim((string) ($input['propertyId'] ?? ''));
        $date = trim((string) ($input['preferredDate'] ?? ''));
        $amount = $input['offerAmount'] ?? null;
        $funding = trim((string) ($input['funding'] ?? ''));
        $requestKey = strtolower(trim($input['requestId'] ?? ''));
        $months = $input['tenancyMonths'] ?? null;
        $occupants = $input['occupants'] ?? null;
        if ($requestKey !== '' && !preg_match('/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i', $requestKey)) {
            return $this->failValidationErrors('Please refresh the form and try again.');
        }
        if (!in_array($kind, ['contact', 'viewing', 'valuation', 'purchase', 'rental'], true)
            || mb_strlen($name) < 2 || mb_strlen($name) > 120
            || !filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 160
            || mb_strlen($phone) > 45 || mb_strlen($subject) < 4 || mb_strlen($subject) > 180
            || mb_strlen($message) < 4 || mb_strlen($message) > 4000 || strlen($slug) > 90) {
            return $this->failValidationErrors('Please review your name, email and message.');
        }
        if (in_array($kind, ['purchase', 'rental'], true) && !preg_match('/^[+()0-9 .-]{7,45}$/', $phone)) {
            return $this->failValidationErrors('Please enter a valid contact phone number.');
        }
        $parsedDate = $date !== '' ? \DateTimeImmutable::createFromFormat('!Y-m-d', $date) : false;
        if (($date !== '' && (!$parsedDate || $parsedDate->format('Y-m-d') !== $date || $date < date('Y-m-d')))
            || (in_array($kind, ['viewing', 'rental'], true) && $date === '')) {
            return $this->failValidationErrors('Please choose a valid date today or in the future.');
        }
        if ($kind === 'purchase' && (!$this->numberInRange($amount, 0.01, 1000000000000)
            || !in_array($funding, ['cash', 'mortgage'], true))) {
            return $this->failValidationErrors('Please review your proposed offer.');
        }
        if ($kind === 'rental' && (!$this->integerInRange($months, 1, 120)
            || !$this->integerInRange($occupants, 1, 20))) {
            return $this->failValidationErrors('Choose a tenancy of 1 to 120 months and 1 to 20 occupants.');
        }
        $amount = $kind === 'purchase' ? round((float) $amount, 2) : null;
        $funding = $kind === 'purchase' ? $funding : '';
        $months = $kind === 'rental' ? (int) $months : null;
        $occupants = $kind === 'rental' ? (int) $occupants : null;
        $db = db_connect();
        $requestHash = hash('sha256', json_encode([$kind, $name, $email, $phone, $subject, $message, $slug, $date, $amount, $funding, $months, $occupants]));
        // A lost response can be retried without creating another enquiry, even if the listing was since unpublished.
        if ($requestKey !== '') {
            $existing = $db->table('enquiries')->where('enquiry_request_key', $requestKey)->get()->getRowArray();
            if ($existing) {
                return $this->enquiryReceipt($existing, $requestHash);
            }
        }
        $property = null;
        if ($slug !== '') {
            $property = db_connect()->table('properties')->where('property_slug', $slug)
                ->where('property_status', 'published')->get()->getRowArray();
            if (!$property) {
                return $this->failValidationErrors('This property is no longer available.');
            }
        }
        if (in_array($kind, ['viewing', 'purchase', 'rental'], true) && !$property) {
            return $this->failValidationErrors('Please choose a property.');
        }
        if (($kind === 'purchase' && $property['property_type'] !== 'sale')
            || ($kind === 'rental' && $property['property_type'] !== 'rent')) {
            return $this->failValidationErrors('This listing is not available for the requested transaction.');
        }
        $reference = 'HN-' . strtoupper(bin2hex(random_bytes(5)));
        $record = [
            'enquiry_reference' => $reference, 'enquiry_kind' => $kind,
            'enquiry_name' => $name, 'enquiry_email' => $email,
            'enquiry_phone' => $phone, 'enquiry_subject' => $subject, 'enquiry_message' => $message,
            'enquiry_property_id' => $property['property_id'] ?? null,
            'enquiry_preferred_date' => $date ?: null,
            'enquiry_offer_amount' => $kind === 'purchase' ? $amount : null,
            'enquiry_funding' => $kind === 'purchase' ? $funding : null,
            'enquiry_rent_amount' => $kind === 'rental' ? $property['property_price'] : null,
            'enquiry_tenancy_months' => $kind === 'rental' ? $months : null,
            'enquiry_occupants' => $kind === 'rental' ? $occupants : null,
            'enquiry_request_key' => $requestKey ?: null, 'enquiry_request_hash' => $requestKey !== '' ? $requestHash : null,
            'enquiry_status' => 'new', 'enquiry_created_at' => date('Y-m-d H:i:s'),
        ];
        try {
            $inserted = $db->table('enquiries')->insert($record);
        } catch (\Throwable $error) {
            $inserted = false;
            log_message('error', 'Enquiry insert failed: ' . $error->getMessage());
        }
        if (!$inserted) {
            if ($requestKey !== '') {
                $existing = $db->table('enquiries')->where('enquiry_request_key', $requestKey)->get()->getRowArray();
                if ($existing) {
                    return $this->enquiryReceipt($existing, $requestHash);
                }
            }
            return $this->failServerError('Your enquiry could not be saved. Please try again.');
        }
        return $this->respondCreated($this->enquiryData($record));
    }

    private function enquiryReceipt(array $record, string $requestHash)
    {
        if (!is_string($record['enquiry_request_hash']) || !hash_equals($record['enquiry_request_hash'], $requestHash)) {
            return $this->fail('This submission was already used for different details. Please refresh the form.', 409);
        }
        return $this->respond($this->enquiryData($record));
    }

    private function enquiryData(array $record): array
    {
        $details = [];
        if ($record['enquiry_kind'] === 'rental') {
            $details = ['monthlyRent' => (float) $record['enquiry_rent_amount'], 'preferredDate' => $record['enquiry_preferred_date'],
                'tenancyMonths' => (int) $record['enquiry_tenancy_months'], 'occupants' => (int) $record['enquiry_occupants']];
        } elseif ($record['enquiry_kind'] === 'purchase') {
            $details = ['offerAmount' => round((float) $record['enquiry_offer_amount'], 2), 'funding' => $record['enquiry_funding']];
        }
        return ['ok' => true, 'reference' => $record['enquiry_reference'], 'status' => 'received', 'details' => $details];
    }
}
