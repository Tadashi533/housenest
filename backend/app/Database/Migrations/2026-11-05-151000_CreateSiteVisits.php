<?php
namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateSiteVisits extends Migration
{
    public function up()
    {
        $this->forge->addField([
            'visit_id' => ['type' => 'BIGINT', 'unsigned' => true, 'auto_increment' => true],
            'visitor_hash' => ['type' => 'CHAR', 'constraint' => 64],
            'visit_path' => ['type' => 'VARCHAR', 'constraint' => 255],
            'visit_day' => ['type' => 'DATE'],
            'page_views' => ['type' => 'INT', 'unsigned' => true, 'default' => 1],
            'last_seen_at' => ['type' => 'DATETIME'],
        ]);
        $this->forge->addKey('visit_id', true);
        $this->forge->addUniqueKey(['visit_day', 'visitor_hash', 'visit_path'], 'unique_daily_page_visit');
        $this->forge->addKey('visit_day');
        $this->forge->createTable('site_visits', true, ['ENGINE' => 'InnoDB']);
    }

    public function down()
    {
        $this->forge->dropTable('site_visits', true);
    }
}
