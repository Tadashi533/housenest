<?php

namespace App\Controllers;

use App\Libraries\DashboardAnalytics;
use App\Libraries\PropertySlug;
use App\Models\PropertyModel;

class AdminApi extends ApiController
{
    public function overview()
    {
        return $this->respond(['overview' => (new DashboardAnalytics())->overview()]);
    }

    public function properties()
    {
        return $this->respond(['items' => (new PropertyModel())->catalog(false)]);
    }

    public function saveProperty(?string $id = null)
    {
        $data = $this->jsonInput();
        if (!is_array($data)) {
            return $this->failValidationErrors('Please complete the property form.');
        }
        foreach (['title', 'kind', 'city', 'address', 'description'] as $field) {
            if (!is_string($data[$field] ?? null)) {
                return $this->failValidationErrors('Please review the property details and try again.');
            }
        }
        $title = trim($data['title']);
        $type = $data['type'] ?? '';
        $kind = trim($data['kind']);
        $price = $data['price'] ?? null;
        $city = trim($data['city']);
        $address = trim($data['address']);
        $description = trim($data['description']);
        $agentId = $data['agentId'] ?? null;
        $images = $data['images'] ?? [];
        $features = $data['features'] ?? [];
        $year = $data['year'] ?? null;
        if (mb_strlen($title) < 3 || mb_strlen($title) > 180
            || !in_array($type, ['sale', 'rent'], true) || mb_strlen($kind) < 2 || mb_strlen($kind) > 70
            || !$this->numberInRange($price, 0.01, 1000000000000)
            || mb_strlen($city) < 2 || mb_strlen($city) > 100 || mb_strlen($address) < 4 || mb_strlen($address) > 255
            || mb_strlen($description) < 15 || mb_strlen($description) > 10000
            || !is_array($images) || count($images) > 20 || !is_array($features) || count($features) > 30
            || !$this->integerInRange($year, 1800, (int) date('Y') + 3)
            || !in_array($data['status'] ?? 'draft', ['draft', 'published'], true)
            || !$this->integerInRange($data['beds'] ?? null, 0, 65535)
            || !$this->integerInRange($data['baths'] ?? null, 0, 65535)
            || !$this->numberInRange($data['area'] ?? null, 0, 9999999999.99)
            || !$this->integerInRange($agentId, 1, 4294967295)
            || !is_bool($data['featured'] ?? false)) {
            return $this->failValidationErrors('Please review the property details and try again.');
        }
        $db = db_connect();
        $existing = null;
        if ($id !== null) {
            $existing = $db->table('properties')->where('property_id', (int) $id)->get()->getRowArray();
            if (!$existing) {
                return $this->failNotFound('Property not found.');
            }
        }
        // Preserve existing public links; generate unique URLs for new listings.
        $slug = $existing['property_slug'] ?? PropertySlug::generate($title, static function (string $candidate) use ($db): bool {
            return $db->table('properties')->where('property_slug', $candidate)->countAllResults() > 0;
        });
        if (!$db->table('agents')->where('agent_id', $agentId)->countAllResults()) {
            return $this->failValidationErrors('Please select an available agent.');
        }
        if (($data['status'] ?? 'draft') === 'published' && !$images) {
            return $this->failValidationErrors('Add at least one photo before publishing.');
        }
        $cleanImages = [];
        foreach ($images as $image) {
            if (!is_string($image) || !preg_match('~^/(images/[a-zA-Z0-9_.-]+|api/media/[a-zA-Z0-9_.-]+)$~', $image)) {
                return $this->failValidationErrors('Please choose images uploaded through the website.');
            }
            $cleanImages[] = $image;
        }
        $cleanFeatures = [];
        foreach ($features as $feature) {
            if (!is_string($feature)) {
                return $this->failValidationErrors('Please enter each property feature as text.');
            }
            $feature = trim($feature);
            if (mb_strlen($feature) > 100) {
                return $this->failValidationErrors('Please shorten the property features.');
            }
            if ($feature !== '') {
                $cleanFeatures[] = $feature;
            }
        }
        $record = [
            'property_slug' => $slug, 'property_title' => $title, 'property_type' => $type,
            'property_kind' => $kind, 'property_price' => round((float) $price, 2), 'property_city' => $city,
            'property_address' => $address, 'property_beds' => (int) ($data['beds'] ?? 0),
            'property_baths' => (int) ($data['baths'] ?? 0), 'property_area' => (float) ($data['area'] ?? 0),
            'property_year' => (int) $year, 'property_description' => $description,
            'property_featured' => !empty($data['featured']) ? 1 : 0,
            'property_status' => $data['status'] ?? 'draft', 'property_agent_id' => (int) $agentId,
            'property_updated_at' => date('Y-m-d H:i:s'),
        ];
        if ($id !== null) {
            $db->transStart();
            $db->table('properties')->where('property_id', (int) $id)->update($record);
            $propertyId = (int) $id;
        } else {
            $db->transStart();
            $record['property_created_at'] = date('Y-m-d H:i:s');
            $db->table('properties')->insert($record);
            $propertyId = (int) $db->insertID();
        }
        $db->table('property_images')->where('image_property_id', $propertyId)->delete();
        $db->table('property_features')->where('feature_property_id', $propertyId)->delete();
        foreach (array_unique($cleanImages) as $position => $url) {
            $db->table('property_images')->insert(['image_property_id' => $propertyId, 'image_url' => $url, 'image_sort_order' => $position]);
        }
        foreach (array_unique($cleanFeatures) as $feature) {
            $db->table('property_features')->insert(['feature_property_id' => $propertyId, 'feature_name' => $feature]);
        }
        $db->transComplete();
        if ($db->transStatus() === false) {
            return $this->failServerError('We could not save this property.');
        }
        return $this->respond(['ok' => true, 'id' => $propertyId, 'slug' => $slug]);
    }

    public function deleteProperty(string $id)
    {
        $db = db_connect();
        if (!$db->table('properties')->where('property_id', (int) $id)->countAllResults()) {
            return $this->failNotFound('Property not found.');
        }
        if (!$db->table('properties')->where('property_id', (int) $id)->update([
            'property_status' => 'draft',
            'property_updated_at' => date('Y-m-d H:i:s'),
        ])) {
            return $this->failServerError('This listing could not be unpublished. Please try again.');
        }
        return $this->respond(['ok' => true, 'message' => 'The listing is now unpublished.']);
    }

    public function agents()
    {
        return $this->respond(['items' => db_connect()->table('agents')->orderBy('agent_name')->get()->getResultArray()]);
    }

    public function saveAgent(?string $id = null)
    {
        $input = $this->jsonInput();
        if ($input === null || !is_string($input['name'] ?? null) || !is_string($input['email'] ?? null)
            || !is_string($input['phone'] ?? '')) {
            return $this->failValidationErrors('Please review the agent contact details.');
        }
        $name = trim($input['name']);
        $email = strtolower(trim($input['email']));
        $phone = trim($input['phone'] ?? '');
        if (mb_strlen($name) < 2 || mb_strlen($name) > 120 || !filter_var($email, FILTER_VALIDATE_EMAIL)
            || mb_strlen($email) > 160 || mb_strlen($phone) > 45
            || ($phone !== '' && !preg_match('/^[+0-9() .-]{7,45}$/', $phone))) {
            return $this->failValidationErrors('Please review the agent contact details.');
        }
        $db = db_connect();
        $record = ['agent_name' => $name, 'agent_email' => $email, 'agent_phone' => $phone];
        if ($id === null) {
            $saved = $db->table('agents')->insert($record);
            $agentId = (int) $db->insertID();
        } else {
            if (!$db->table('agents')->where('agent_id', (int) $id)->countAllResults()) {
                return $this->failNotFound('Agent not found.');
            }
            $saved = $db->table('agents')->where('agent_id', (int) $id)->update($record);
            $agentId = (int) $id;
        }
        if (!$saved) {
            return $this->failServerError('The agent could not be saved. Please try again.');
        }
        return $this->respond(['ok' => true, 'id' => $agentId]);
    }

    public function deleteAgent(string $id)
    {
        $db = db_connect();
        if (!$db->table('agents')->where('agent_id', (int) $id)->countAllResults()) {
            return $this->failNotFound('Agent not found.');
        }
        if ($db->table('properties')->where('property_agent_id', (int) $id)->countAllResults()) {
            return $this->failValidationErrors('This agent is assigned to properties. Please reassign those listings first.');
        }
        try {
            $deleted = $db->table('agents')->where('agent_id', (int) $id)->delete();
        } catch (\CodeIgniter\Database\Exceptions\DatabaseException $error) {
            return $this->failValidationErrors('This agent is assigned to properties. Please reassign those listings first.');
        }
        if (!$deleted) {
            return $this->failServerError('The agent could not be removed. Please try again.');
        }
        return $this->respond(['ok' => true]);
    }

    public function enquiries()
    {
        $page = $this->request->getGet('page') ?? 1;
        $pageSize = $this->request->getGet('limit') ?? 50;
        $status = $this->request->getGet('status') ?? '';
        $kind = $this->request->getGet('kind') ?? '';
        $search = $this->request->getGet('search') ?? '';
        if (!$this->integerInRange($page, 1, 2147483647) || !$this->integerInRange($pageSize, 1, 100)
            || !in_array($status, ['', 'new', 'in_progress', 'closed'], true)
            || !in_array($kind, ['', 'contact', 'viewing', 'valuation', 'purchase', 'rental'], true)
            || !is_string($search) || mb_strlen($search) > 180) {
            return $this->failValidationErrors('Please choose valid enquiry filters.');
        }
        $builder = db_connect()->table('enquiries e')
            ->join('properties p', 'p.property_id = e.enquiry_property_id', 'left');
        if ($status !== '') {
            $builder->where('e.enquiry_status', $status);
        }
        if ($kind !== '') {
            $builder->where('e.enquiry_kind', $kind);
        }
        if (trim($search) !== '') {
            $builder->groupStart()->like('e.enquiry_name', trim($search))
                ->orLike('e.enquiry_email', trim($search))->orLike('e.enquiry_reference', trim($search))
                ->orLike('e.enquiry_subject', trim($search))->orLike('p.property_title', trim($search))->groupEnd();
        }
        $total = (clone $builder)->countAllResults();
        $pageSize = (int) $pageSize;
        $pages = max(1, (int) ceil($total / $pageSize));
        $page = min((int) $page, $pages);
        $items = $builder->select('e.*, p.property_title, p.property_slug')
            ->orderBy('e.enquiry_created_at', 'DESC')->orderBy('e.enquiry_id', 'DESC')
            ->limit($pageSize, ($page - 1) * $pageSize)->get()->getResultArray();
        return $this->respond(compact('items', 'total', 'page', 'pageSize', 'pages'));
    }

    public function updateEnquiry(string $id)
    {
        $input = $this->jsonInput();
        $status = $input['status'] ?? '';
        if (!in_array($status, ['new', 'in_progress', 'closed'], true)) {
            return $this->failValidationErrors('Please choose a valid enquiry status.');
        }
        $db = db_connect();
        if (!$db->table('enquiries')->where('enquiry_id', (int) $id)->countAllResults()) {
            return $this->failNotFound('Enquiry not found.');
        }
        if (!$db->table('enquiries')->where('enquiry_id', (int) $id)->update(['enquiry_status' => $status])) {
            return $this->failServerError('The enquiry status could not be saved. Please try again.');
        }
        return $this->respond(['ok' => true]);
    }

    public function settings()
    {
        $rows = db_connect()->table('settings')->get()->getResultArray();
        $values = [];
        foreach ($rows as $row) {
            $values[$row['setting_key']] = $row['setting_value'];
        }
        return $this->respond(['settings' => $values]);
    }

    public function saveSettings()
    {
        $allowed = ['site_email', 'site_phone', 'site_phone_secondary', 'site_address', 'site_tagline'];
        $input = $this->jsonInput();
        if (!is_array($input)) {
            return $this->failValidationErrors('Please enter your website settings.');
        }
        $db = db_connect();
        $changes = [];
        foreach ($allowed as $key) {
            if (!array_key_exists($key, $input)) {
                continue;
            }
            if (!is_string($input[$key])) {
                return $this->failValidationErrors('Please check the contact details.');
            }
            $value = trim($input[$key]);
            if (mb_strlen($value) > 500 || ($key === 'site_email' && $value !== '' && !filter_var($value, FILTER_VALIDATE_EMAIL))) {
                return $this->failValidationErrors('Please check the contact details.');
            }
            if (in_array($key, ['site_phone', 'site_phone_secondary'], true) && $value !== '') {
                $digits = preg_replace('/[\s().-]/', '', $value);
                $digits = preg_replace('/^(?:\+|00)/', '', $digits);
                if (!preg_match('/^[1-9][0-9]{6,14}$/', $digits)) {
                    return $this->failValidationErrors('Enter phone numbers with a country code, starting with +.');
                }
                $value = '+' . $digits;
            }
            $changes[$key] = $value;
        }
        $db->transStart();
        foreach ($changes as $key => $value) {
            $db->table('settings')->replace(['setting_key' => $key, 'setting_value' => $value]);
        }
        $db->transComplete();
        if (!$db->transStatus()) {
            return $this->failServerError('Settings could not be saved. Please try again.');
        }
        $settings = [];
        foreach ($db->table('settings')->get()->getResultArray() as $row) {
            $settings[$row['setting_key']] = $row['setting_value'];
        }
        return $this->respond(['ok' => true, 'settings' => $settings]);
    }

    public function upload()
    {
        $file = $this->request->getFile('image');
        if (!$file || !$file->isValid() || $file->getSize() > 5 * 1024 * 1024 || !in_array($file->getMimeType(), ['image/jpeg', 'image/png', 'image/webp'], true)) {
            return $this->failValidationErrors('Choose a JPG, PNG or WebP image smaller than 5 MB.');
        }
        $dimensions = @getimagesize($file->getTempName());
        if (!$dimensions || $dimensions[0] * $dimensions[1] > 40000000) {
            return $this->failValidationErrors('Choose a valid image with no more than 40 million pixels.');
        }
        $extensions = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
        $name = bin2hex(random_bytes(16)) . '.' . $extensions[$file->getMimeType()];
        try {
            $file->move(FCPATH . 'uploads', $name);
        } catch (\Throwable $error) {
            log_message('error', 'Image upload failed: ' . $error->getMessage());
            return $this->failServerError('The image could not be saved. Please try again.');
        }
        return $this->respondCreated(['url' => '/api/media/' . $name]);
    }
}
