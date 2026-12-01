<?php
namespace App\Libraries;

use DateTimeImmutable;

final class DashboardAnalytics
{
    public function overview(): array
    {
        $db = db_connect();
        $today = new DateTimeImmutable('today');
        $start = $today->modify('-29 days')->format('Y-m-d');
        $monthStart = $today->modify('first day of this month')->modify('-5 months')->format('Y-m-d');
        $listings = $db->table('properties')->select("COUNT(*) AS total, SUM(property_status = 'published') AS published, SUM(property_status = 'draft') AS drafts, SUM(property_status = 'published' AND property_type = 'sale') AS for_sale, SUM(property_status = 'published' AND property_type = 'rent') AS for_rent", false)->get()->getRowArray();
        $enquiries = $db->table('enquiries')->select("COUNT(*) AS total, SUM(enquiry_status = 'new') AS new_count, SUM(enquiry_kind = 'purchase') AS purchases, SUM(enquiry_kind = 'rental') AS rentals", false)->get()->getRowArray();
        $traffic = $db->table('site_visits')->select('COUNT(DISTINCT visitor_hash) AS visitors, COALESCE(SUM(page_views), 0) AS views', false)->where('visit_day >=', $start)->where('visit_day <=', $today->format('Y-m-d'))->get()->getRowArray();
        $visitorsToday = $db->table('site_visits')->select('COUNT(DISTINCT visitor_hash) AS total', false)->where('visit_day', $today->format('Y-m-d'))->get()->getRowArray();
        $firstVisit = $db->table('site_visits')->selectMin('visit_day')->get()->getRowArray();

        $dailyRows = $db->table('site_visits')->select('visit_day, COUNT(DISTINCT visitor_hash) AS visitors, SUM(page_views) AS views', false)->where('visit_day >=', $start)->where('visit_day <=', $today->format('Y-m-d'))->groupBy('visit_day')->get()->getResultArray();
        $dailyByDate = array_column($dailyRows, null, 'visit_day');
        $daily = [];
        for ($offset = 29; $offset >= 0; $offset--) {
            $date = $today->modify("-{$offset} days")->format('Y-m-d');
            $daily[] = ['date' => $date, 'visitors' => (int) ($dailyByDate[$date]['visitors'] ?? 0), 'views' => (int) ($dailyByDate[$date]['views'] ?? 0)];
        }

        $monthlyRows = $db->table('enquiries')->select("DATE_FORMAT(enquiry_created_at, '%Y-%m') AS month, enquiry_kind, COUNT(*) AS total", false)->where('enquiry_created_at >=', $monthStart . ' 00:00:00')->where('enquiry_created_at <', $today->modify('+1 day')->format('Y-m-d') . ' 00:00:00')->groupBy(['month', 'enquiry_kind'])->get()->getResultArray();
        $byMonth = [];
        foreach ($monthlyRows as $row) {
            $byMonth[$row['month']][$row['enquiry_kind']] = (int) $row['total'];
        }
        $monthly = [];
        for ($offset = 5; $offset >= 0; $offset--) {
            $month = $today->modify('first day of this month')->modify("-{$offset} months")->format('Y-m');
            $monthly[] = ['month' => $month, 'contact' => $byMonth[$month]['contact'] ?? 0, 'viewing' => $byMonth[$month]['viewing'] ?? 0, 'valuation' => $byMonth[$month]['valuation'] ?? 0, 'purchase' => $byMonth[$month]['purchase'] ?? 0, 'rental' => $byMonth[$month]['rental'] ?? 0];
        }
        $topPages = $db->table('site_visits')->select('visit_path AS path, SUM(page_views) AS views', false)->where('visit_day >=', $start)->where('visit_day <=', $today->format('Y-m-d'))->groupBy('visit_path')->orderBy('views', 'DESC')->orderBy('visit_path', 'ASC')->limit(5)->get()->getResultArray();
        $workload = $db->table('agents a')->select('a.agent_id AS id, a.agent_name AS name, COUNT(p.property_id) AS listings', false)->join('properties p', 'p.property_agent_id = a.agent_id', 'left')->groupBy(['a.agent_id', 'a.agent_name'])->orderBy('listings', 'DESC')->orderBy('a.agent_name', 'ASC')->limit(5)->get()->getResultArray();
        $recent = $db->table('enquiries')->select('enquiry_id AS id, enquiry_name AS name, enquiry_subject AS subject, enquiry_kind AS kind, enquiry_status AS status, enquiry_created_at AS createdAt')->orderBy('enquiry_created_at', 'DESC')->orderBy('enquiry_id', 'DESC')->limit(5)->get()->getResultArray();

        return [
            'properties' => (int) $listings['total'], 'published' => (int) ($listings['published'] ?? 0),
            'enquiries' => (int) $enquiries['total'], 'newEnquiries' => (int) ($enquiries['new_count'] ?? 0), 'purchaseEnquiries' => (int) ($enquiries['purchases'] ?? 0), 'rentalEnquiries' => (int) ($enquiries['rentals'] ?? 0),
            'agents' => $db->table('agents')->countAllResults(),
            'visitors' => (int) $traffic['visitors'], 'pageViews' => (int) $traffic['views'], 'visitorsToday' => (int) $visitorsToday['total'],
            'trackingSince' => $firstVisit['visit_day'] ?? null, 'periodStart' => $start, 'periodEnd' => $today->format('Y-m-d'),
            'dailyTraffic' => $daily, 'monthlyEnquiries' => $monthly,
            'listingMix' => ['sale' => (int) ($listings['for_sale'] ?? 0), 'rent' => (int) ($listings['for_rent'] ?? 0), 'draft' => (int) ($listings['drafts'] ?? 0)],
            'topPages' => array_map(static fn ($row) => ['path' => $row['path'], 'views' => (int) $row['views']], $topPages),
            'agentWorkload' => array_map(static fn ($row) => ['id' => (int) $row['id'], 'name' => $row['name'], 'listings' => (int) $row['listings']], $workload),
            'recentEnquiries' => $recent,
        ];
    }
}
