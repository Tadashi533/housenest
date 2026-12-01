<?php
namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddAdminProfile extends Migration
{
    public function up()
    {
        foreach (['user_name' => 120, 'user_phone' => 45] as $field => $length) {
            if (!$this->db->fieldExists($field, 'admin_users')) {
                $this->forge->addColumn('admin_users', [$field => ['type' => 'VARCHAR', 'constraint' => $length, 'default' => '']]);
            }
        }
        $this->db->query("INSERT IGNORE INTO settings (setting_key, setting_value) VALUES ('site_phone_secondary', '')");
    }

    public function down()
    {
        $this->forge->dropColumn('admin_users', ['user_name', 'user_phone']);
        $this->db->table('settings')->where('setting_key', 'site_phone_secondary')->delete();
    }
}
