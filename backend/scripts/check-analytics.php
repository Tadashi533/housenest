<?php
// Test real tracking and aggregates without retaining test traffic or enquiries.
define('FCPATH', dirname(__DIR__) . '/public/');
define('ENVIRONMENT', 'production');
require FCPATH . '../app/Config/Paths.php';
$paths = new Config\Paths();
require $paths->systemDirectory . '/Boot.php';
CodeIgniter\Boot::bootConsole($paths);
set_exception_handler(static function (\Throwable $error): void { fwrite(STDERR, 'FAIL ' . $error->getMessage() . PHP_EOL); exit(1); });
date_default_timezone_set(config('App')->appTimezone);

$db = db_connect();
$analytics = new App\Libraries\DashboardAnalytics();
$before = $analytics->overview();
$rowsBefore = $db->table('site_visits')->countAllResults();
$uuid = static fn (): string => bin2hex(random_bytes(4)) . '-' . bin2hex(random_bytes(2)) . '-4' . substr(bin2hex(random_bytes(2)), 0, 3) . '-a' . substr(bin2hex(random_bytes(2)), 0, 3) . '-' . bin2hex(random_bytes(6));
$check = static function (bool $ok, string $label): void {
    if (!$ok) throw new RuntimeException($label);
    echo 'PASS ' . $label . PHP_EOL;
};
$track = static function (string $visitor, string $path): int {
    $config = config('App');
    $request = new CodeIgniter\HTTP\IncomingRequest($config, new CodeIgniter\HTTP\URI('http://localhost/'), json_encode(['visitorId' => $visitor, 'path' => $path]), new CodeIgniter\HTTP\UserAgent());
    $controller = new App\Controllers\PublicApi();
    $controller->initController($request, new CodeIgniter\HTTP\Response($config), service('logger'));
    return $controller->visit()->getStatusCode();
};
$db->transBegin();
try {
    $first = $uuid();
    $second = $uuid();
    $check($track($first, '/') === 200 && $track($first, '/') === 200 && $track($first, '/properties') === 200 && $track($second, '/') === 200, 'Public page visits are accepted');
    $after = $analytics->overview();
    $check($after['visitors'] === $before['visitors'] + 2 && $after['pageViews'] === $before['pageViews'] + 4, 'Repeat visits add views without duplicating unique browsers');
    $check($after['visitorsToday'] === $before['visitorsToday'] + 2 && count($after['dailyTraffic']) === 30, 'Today counts and the complete 30-day chart agree');
    $check($track($first, '/admin') === 400 && $track($first, '/api/admin/me') === 400 && $track('invalid', '/') === 400 && $track($first, '/?email=private') === 400, 'Admin paths, API paths, malformed visitors and query strings are rejected');
    $db->table('site_visits')->insert(['visitor_hash' => hash('sha256', $first), 'visit_path' => '/', 'visit_day' => date('Y-m-d', strtotime('-1 day')), 'page_views' => 1, 'last_seen_at' => date('Y-m-d H:i:s')]);
    $sameBrowser = $analytics->overview();
    $check($sameBrowser['visitors'] === $after['visitors'] && $sameBrowser['pageViews'] === $after['pageViews'] + 1, 'A returning browser is counted once across the entire period');
    $db->table('site_visits')->insert(['visitor_hash' => hash('sha256', $uuid()), 'visit_path' => '/', 'visit_day' => date('Y-m-d', strtotime('-40 days')), 'page_views' => 9, 'last_seen_at' => date('Y-m-d H:i:s')]);
    $outsideWindow = $analytics->overview();
    $check($outsideWindow['visitors'] === $sameBrowser['visitors'] && $outsideWindow['pageViews'] === $sameBrowser['pageViews'], 'Visits outside the selected period are excluded');
    foreach ([['viewing', 'new', date('Y-m-d H:i:s')], ['purchase', 'closed', date('Y-m-15 12:00:00', strtotime('first day of last month'))], ['rental', 'new', date('Y-m-d H:i:s')]] as [$kind, $status, $created]) {
        $db->table('enquiries')->insert(['enquiry_reference' => 'analytics-' . bin2hex(random_bytes(8)), 'enquiry_kind' => $kind, 'enquiry_name' => 'Analytics test', 'enquiry_email' => 'analytics@example.invalid', 'enquiry_subject' => 'Temporary analytics check', 'enquiry_message' => 'This transaction will be rolled back.', 'enquiry_status' => $status, 'enquiry_created_at' => $created]);
    }
    $db->table('agents')->insert(['agent_name' => 'Temporary analytics agent', 'agent_email' => 'analytics@example.invalid', 'agent_phone' => '']);
    $result = $analytics->overview();
    $check($result['agents'] === $before['agents'] + 1 && $result['enquiries'] === $before['enquiries'] + 3 && $result['newEnquiries'] === $before['newEnquiries'] + 2, 'Agent and enquiry metrics come from real database records');
    $check(count($result['monthlyEnquiries']) === 6 && $result['monthlyEnquiries'][5]['viewing'] === $before['monthlyEnquiries'][5]['viewing'] + 1 && $result['monthlyEnquiries'][4]['purchase'] === $before['monthlyEnquiries'][4]['purchase'] + 1, 'Monthly enquiry charts preserve categories and fill missing months with zero');
    $check($result['rentalEnquiries'] === $before['rentalEnquiries'] + 1 && $result['monthlyEnquiries'][5]['rental'] === $before['monthlyEnquiries'][5]['rental'] + 1, 'Rental enquiries appear in both overview totals and monthly graphs');
    $check(array_sum($result['listingMix']) === $result['properties'], 'The listing chart matches the total property count');
} finally {
    $db->transRollback();
}
$check($db->table('site_visits')->countAllResults() === $rowsBefore && $analytics->overview()['enquiries'] === $before['enquiries'], 'All temporary analytics changes were rolled back');
