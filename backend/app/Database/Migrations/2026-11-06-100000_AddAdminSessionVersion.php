<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddAdminSessionVersion extends Migration
{
    public function up()
    {
        if (!$this->db->fieldExists('user_session_version', 'admin_users')) {
            $this->forge->addColumn('admin_users', [
                'user_session_version' => [
                    'type' => 'INT',
                    'unsigned' => true,
                    'default' => 1,
                ],
            ]);
        }
    }

    public function down()
    {
        if ($this->db->fieldExists('user_session_version', 'admin_users')) {
            $this->forge->dropColumn('admin_users', 'user_session_version');
        }
    }
}
