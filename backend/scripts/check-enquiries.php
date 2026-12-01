<?php
// Exercise real enquiry controllers and MySQL; always roll back the fixtures.
define('FCPATH', dirname(__DIR__) . '/public/');
define('ENVIRONMENT', 'production');
require FCPATH . '../app/Config/Paths.php';
$paths = new Config\Paths();
require $paths->systemDirectory . '/Boot.php';
CodeIgniter\Boot::bootConsole($paths);
set_exception_handler(static function (\Throwable $error): void {
    fwrite(STDERR, 'FAIL ' . $error->getMessage() . PHP_EOL);
    exit(1);
});

$db = db_connect();
if (in_array('--cleanup-browser', $argv, true)) {
    $references = json_decode(stream_get_contents(STDIN), true, 512, JSON_THROW_ON_ERROR);
    if (!is_array($references)) throw new RuntimeException('Expected the browser check reference list.');
    foreach ($references as $reference) {
        if (!is_string($reference) || !preg_match('/^HN-[A-F0-9]{10}$/', $reference)) throw new RuntimeException('Invalid test reference.');
        $db->table('enquiries')->where('enquiry_reference', $reference)
            ->where('enquiry_email', 'flow-check@example.invalid')->where('enquiry_name', 'HouseNest Flow Check')->delete();
    }
    echo 'PASS browser test enquiries removed' . PHP_EOL;
    exit(0);
}
$before = $db->table('enquiries')->countAllResults();
$sale = $db->table('properties')->where('property_status', 'published')->where('property_type', 'sale')->get()->getRowArray();
$rent = $db->table('properties')->where('property_status', 'published')->where('property_type', 'rent')->get()->getRowArray();
if (!$sale || !$rent) throw new RuntimeException('Provide at least one published sale and rental listing.');
$requestId = static function (): string {
    $bytes = random_bytes(16);
    $bytes[6] = chr((ord($bytes[6]) & 0x0f) | 0x40);
    $bytes[8] = chr((ord($bytes[8]) & 0x3f) | 0x80);
    $hex = bin2hex($bytes);
    return substr($hex, 0, 8) . '-' . substr($hex, 8, 4) . '-' . substr($hex, 12, 4) . '-' . substr($hex, 16, 4) . '-' . substr($hex, 20);
};
$send = static function ($payload, int $expected = 400): array {
    $config = config('App');
    $body = is_string($payload) ? $payload : json_encode($payload);
    $request = new CodeIgniter\HTTP\IncomingRequest($config, new CodeIgniter\HTTP\URI('http://localhost/'), $body, new CodeIgniter\HTTP\UserAgent());
    $controller = new App\Controllers\PublicApi();
    $controller->initController($request, new CodeIgniter\HTTP\Response($config), service('logger'));
    $response = $controller->enquiry();
    if ($response->getStatusCode() !== $expected) throw new RuntimeException("Expected $expected, received " . $response->getStatusCode() . ': ' . $response->getBody());
    return json_decode($response->getBody(), true, 512, JSON_THROW_ON_ERROR);
};
$base = ['name' => 'HouseNest Regression', 'email' => 'regression@example.invalid', 'phone' => '+265991234567', 'subject' => 'Property flow regression check', 'message' => 'Temporary enquiry used for a rolled back integration check.'];
$purchase = $base + ['kind' => 'purchase', 'propertyId' => $sale['property_slug'], 'offerAmount' => 120000.50, 'funding' => 'cash', 'requestId' => $requestId()];
$rental = $base + ['kind' => 'rental', 'propertyId' => $rent['property_slug'], 'preferredDate' => date('Y-m-d', strtotime('+7 days')), 'tenancyMonths' => 12, 'occupants' => 2, 'requestId' => $requestId()];

$db->transBegin();
try {
    $receipt = $send($purchase, 201);
    $repeat = $send($purchase, 200);
    if ($receipt['reference'] !== $repeat['reference']) throw new RuntimeException('Retry changed the reference.');
    $send(array_replace($purchase, ['offerAmount' => 100]), 409);
    $row = $db->table('enquiries')->where('enquiry_reference', $receipt['reference'])->get()->getRowArray();
    if ($row['enquiry_status'] !== 'new' || (float) $row['enquiry_offer_amount'] !== 120000.50) throw new RuntimeException('Purchase details were not saved.');
    echo 'PASS purchase saved, retry reuses receipt, conflicting retry rejected' . PHP_EOL;

    $receipt = $send($rental, 201);
    if ((float) $receipt['details']['monthlyRent'] !== (float) $rent['property_price']) throw new RuntimeException('Receipt does not use the saved monthly rent.');
    $row = $db->table('enquiries')->where('enquiry_reference', $receipt['reference'])->get()->getRowArray();
    if ($row['enquiry_kind'] !== 'rental' || (int) $row['enquiry_tenancy_months'] !== 12 || (int) $row['enquiry_occupants'] !== 2
        || (float) $row['enquiry_rent_amount'] !== (float) $rent['property_price'] || $row['enquiry_preferred_date'] !== $rental['preferredDate']) {
        throw new RuntimeException('Rental details were not saved.');
    }
    $db->table('properties')->where('property_id', $rent['property_id'])->update(['property_status' => 'draft']);
    if ($send($rental, 200)['reference'] !== $receipt['reference']) throw new RuntimeException('Lost rental response could not be retried after unpublishing.');
    $send(array_replace($rental, ['requestId' => $requestId()]));
    $db->table('properties')->where('property_id', $rent['property_id'])->update(['property_status' => 'published']);
    echo 'PASS rental saved with server rent, tenancy, occupants and move-in; unpublished listing rejected' . PHP_EOL;

    $send(array_replace($purchase, ['requestId' => $requestId(), 'propertyId' => $rent['property_slug']]));
    $send(array_replace($rental, ['requestId' => $requestId(), 'propertyId' => $sale['property_slug']]));
    foreach (['-1', 0, 'not-a-price', [], 1000000000001] as $amount) $send(array_replace($purchase, ['offerAmount' => $amount]));
    foreach (['2027-02-30', 'yesterday', date('Y-m-d', strtotime('-1 day')), ''] as $date) $send(array_replace($rental, ['preferredDate' => $date]));
    foreach ([['tenancyMonths' => 0], ['tenancyMonths' => 121], ['tenancyMonths' => 1.5], ['occupants' => 0], ['occupants' => 21], ['phone' => ''], ['name' => []], ['propertyId' => []]] as $invalid) $send(array_replace($rental, $invalid));
    $send(array_replace($base, ['kind' => 'viewing', 'propertyId' => $sale['property_slug'], 'preferredDate' => '']));
    $send(array_replace($base, ['kind' => 'viewing', 'propertyId' => $sale['property_slug'], 'preferredDate' => date('Y-m-d')]), 201);
    $send('{"kind":');
    $send([]);
    echo 'PASS wrong listing type, invalid prices/dates, missing fields and malformed JSON rejected' . PHP_EOL;

    $config = config('App');
    $controller = new App\Controllers\AdminApi();
    $request = new CodeIgniter\HTTP\IncomingRequest($config, new CodeIgniter\HTTP\URI('http://localhost/'), null, new CodeIgniter\HTTP\UserAgent());
    $controller->initController($request, new CodeIgniter\HTTP\Response($config), service('logger'));
    $adminData = json_decode($controller->enquiries()->getBody(), true, 512, JSON_THROW_ON_ERROR);
    if (!array_filter($adminData['items'], static fn ($item) => $item['enquiry_reference'] === $receipt['reference'] && $item['property_slug'] === $rent['property_slug'])) throw new RuntimeException('Admin inbox is missing the rental.');
    echo 'PASS rental appears in the admin inbox with its linked property' . PHP_EOL;
} finally {
    $db->transRollback();
}
if ($db->table('enquiries')->countAllResults() !== $before) throw new RuntimeException('Temporary enquiries were not rolled back.');
echo 'PASS all enquiry and listing fixtures rolled back' . PHP_EOL;
