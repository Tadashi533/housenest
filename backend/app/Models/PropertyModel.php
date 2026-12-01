<?php

namespace App\Models;

use CodeIgniter\Model;

class PropertyModel extends Model
{
    protected $table = 'properties';
    protected $primaryKey = 'property_id';
    protected $returnType = 'array';
    protected $allowedFields = [
        'property_slug', 'property_title', 'property_type', 'property_kind', 'property_price',
        'property_city', 'property_address', 'property_beds', 'property_baths', 'property_area',
        'property_year', 'property_description', 'property_featured', 'property_status', 'property_agent_id',
    ];
    protected $useTimestamps = true;
    protected $createdField = 'property_created_at';
    protected $updatedField = 'property_updated_at';

    public function catalog(bool $publishedOnly = true, ?string $slug = null): array
    {
        $builder = $this->db->table('properties p')->select('p.*, a.agent_name, a.agent_email, a.agent_phone')
            ->join('agents a', 'a.agent_id = p.property_agent_id', 'left');
        if ($publishedOnly) {
            $builder->where('p.property_status', 'published');
        }
        if ($slug !== null) {
            $builder->where('p.property_slug', $slug);
        }
        $records = $builder->orderBy('p.property_featured', 'DESC')->orderBy('p.property_id', 'DESC')->get()->getResultArray();
        if (!$records) {
            return [];
        }
        $ids = array_column($records, 'property_id');
        $images = $this->db->table('property_images')->whereIn('image_property_id', $ids)
            ->orderBy('image_sort_order', 'ASC')->get()->getResultArray();
        $features = $this->db->table('property_features')->whereIn('feature_property_id', $ids)
            ->get()->getResultArray();
        $byImages = [];
        foreach ($images as $image) {
            $byImages[$image['image_property_id']][] = $image['image_url'];
        }
        $byFeatures = [];
        foreach ($features as $feature) {
            $byFeatures[$feature['feature_property_id']][] = $feature['feature_name'];
        }
        return array_map(static function (array $p) use ($byImages, $byFeatures): array {
            $id = $p['property_id'];
            return [
                'dbId' => (int) $id, 'id' => $p['property_slug'], 'title' => $p['property_title'],
                'type' => $p['property_type'], 'kind' => $p['property_kind'], 'price' => (float) $p['property_price'],
                'city' => $p['property_city'], 'address' => $p['property_address'],
                'beds' => (int) $p['property_beds'], 'baths' => (int) $p['property_baths'],
                'area' => (float) $p['property_area'], 'year' => (int) $p['property_year'],
                'description' => $p['property_description'], 'images' => $byImages[$id] ?? [],
                'features' => $byFeatures[$id] ?? [], 'featured' => (bool) $p['property_featured'],
                'status' => $p['property_status'], 'agentId' => (int) $p['property_agent_id'],
                'agent' => [
                    'name' => $p['agent_name'] ?? 'HouseNest Team',
                    'email' => $p['agent_email'] ?? 'housenest@gmail.com',
                    'phone' => $p['agent_phone'] ?? '',
                ],
            ];
        }, $records);
    }
}
