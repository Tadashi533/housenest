<?php
// Exercise the real save controller in a transaction that is always rolled back.
define('FCPATH', dirname(__DIR__) . '/public/');
define('ENVIRONMENT', 'production');
require FCPATH . '../app/Config/Paths.php';
$paths = new Config\Paths();
require $paths->systemDirectory . '/Boot.php';
CodeIgniter\Boot::bootConsole($paths);

$db = db_connect();
$before = $db->table('properties')->countAllResults();
$agent = $db->table('agents')->get()->getRowArray();
if (!$agent) {
    throw new RuntimeException('This check requires an existing property agent.');
}
$payload = [
    'title' => 'HouseNest Slug Integration ' . bin2hex(random_bytes(4)),
    'type' => 'sale', 'kind' => 'House', 'price' => 100000,
    'city' => 'Lilongwe', 'address' => '123 Integration Street',
    'description' => 'Temporary property used for a rolled back integration check.',
    'agentId' => (int) $agent['agent_id'], 'images' => ['/images/p1.jpg'],
    'features' => ['Garden'], 'year' => 2020, 'beds' => 2, 'baths' => 1, 'area' => 80,
    'status' => 'draft',
];
$save = static function (array $data, ?string $id = null): array {
    $config = config('App');
    $request = new CodeIgniter\HTTP\IncomingRequest($config, new CodeIgniter\HTTP\URI('http://localhost/'), json_encode($data), new CodeIgniter\HTTP\UserAgent());
    $controller = new App\Controllers\AdminApi();
    $controller->initController($request, new CodeIgniter\HTTP\Response($config), service('logger'));
    $response = $controller->saveProperty($id);
    if ($response->getStatusCode() !== 200) {
        throw new RuntimeException('Property save failed: ' . $response->getBody());
    }
    return json_decode($response->getBody(), true, 512, JSON_THROW_ON_ERROR);
};
$db->transBegin();
try {
    $first = $save($payload);
    $second = $save($payload);
    if ($first['slug'] === $second['slug'] || $second['slug'] !== $first['slug'] . '-2') {
        throw new RuntimeException('Duplicate titles did not receive unique generated URLs.');
    }
    echo 'PASS properties save without a slug and duplicate titles receive unique URLs' . PHP_EOL;
    $payload['title'] = 'Changed integration title';
    $payload['id'] = 'manual-slug-should-be-ignored';
    $updated = $save($payload, (string) $first['id']);
    if ($updated['slug'] !== $first['slug']) {
        throw new RuntimeException('Editing unexpectedly changed an existing public URL.');
    }
    echo 'PASS editing preserves the public URL and ignores manual slug overrides' . PHP_EOL;
} finally {
    $db->transRollback();
}
if ($db->table('properties')->countAllResults() !== $before) {
    throw new RuntimeException('Integration fixtures were not rolled back.');
}
echo 'PASS all temporary property changes rolled back' . PHP_EOL;
