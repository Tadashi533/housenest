<?php
namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddRentalEnquiries extends Migration
{
    public function up()
    {
        $this->db->query("ALTER TABLE enquiries MODIFY enquiry_kind ENUM('contact','viewing','valuation','purchase','rental') NOT NULL");
        $columns = [
            'enquiry_rent_amount' => ['type' => 'DECIMAL', 'constraint' => '16,2', 'null' => true],
            'enquiry_tenancy_months' => ['type' => 'SMALLINT', 'unsigned' => true, 'null' => true],
            'enquiry_occupants' => ['type' => 'SMALLINT', 'unsigned' => true, 'null' => true],
            'enquiry_request_key' => ['type' => 'VARCHAR', 'constraint' => 36, 'null' => true],
            'enquiry_request_hash' => ['type' => 'CHAR', 'constraint' => 64, 'null' => true],
        ];
        foreach ($columns as $name => $definition) {
            if (!$this->db->fieldExists($name, 'enquiries')) {
                $this->forge->addColumn('enquiries', [$name => $definition]);
            }
        }
        if (!isset($this->db->getIndexData('enquiries')['idx_enquiry_request'])) {
            $this->db->query('CREATE UNIQUE INDEX idx_enquiry_request ON enquiries (enquiry_request_key)');
        }
    }

    public function down()
    {
        if ($this->db->table('enquiries')->where('enquiry_kind', 'rental')->countAllResults()) {
            throw new \RuntimeException('Keep this migration while rental enquiries exist.');
        }
        $this->forge->dropKey('enquiries', 'idx_enquiry_request');
        $this->forge->dropColumn('enquiries', ['enquiry_rent_amount', 'enquiry_tenancy_months', 'enquiry_occupants', 'enquiry_request_key', 'enquiry_request_hash']);
        $this->db->query("ALTER TABLE enquiries MODIFY enquiry_kind ENUM('contact','viewing','valuation','purchase') NOT NULL");
    }
}
