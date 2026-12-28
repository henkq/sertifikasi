<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Certification_model extends CI_Model
{
    public function get_schemes()
    {
        return $this->db
            ->order_by('name', 'ASC')
            ->get('certification_schemes')
            ->result_array();
    }

    public function get_filtered($filters = array())
    {
        $this->db
            ->select('c.*, e.name AS employee_name, e.nip, e.position, e.unit_id, e.avatar_path, u.name AS unit_name, s.name AS scheme_name, s.code AS scheme_code, s.category AS scheme_category, a.original_name AS attachment_name, a.mime_type AS attachment_mime')
            ->from('certifications c')
            ->join('employees e', 'e.id = c.employee_id', 'inner')
            ->join('units u', 'u.id = e.unit_id', 'left')
            ->join('certification_schemes s', 's.id = c.scheme_id', 'inner')
            ->join('attachments a', 'a.id = c.attachment_id', 'left');

        if (!empty($filters['q'])) {
            $this->db->group_start();
            $this->db->like('e.name', $filters['q']);
            $this->db->or_like('e.nip', $filters['q']);
            $this->db->or_like('s.name', $filters['q']);
            $this->db->or_like('c.certificate_number', $filters['q']);
            $this->db->or_like('c.issuer', $filters['q']);
            $this->db->group_end();
        }
        if (!empty($filters['unit_id'])) {
            $this->db->where('e.unit_id', $filters['unit_id']);
        }
        if (!empty($filters['scheme_id'])) {
            $this->db->where('c.scheme_id', $filters['scheme_id']);
        }
        if (!empty($filters['status'])) {
            $today = date('Y-m-d');
            if ($filters['status'] === 'expired') {
                $this->db->where('c.expiry_date <', $today);
            } elseif ($filters['status'] === 'critical') {
                $this->db->where('c.expiry_date >=', $today);
                $this->db->where('c.expiry_date <=', date('Y-m-d', strtotime('+30 days')));
            } elseif ($filters['status'] === 'warning') {
                $this->db->where('c.expiry_date >', date('Y-m-d', strtotime('+30 days')));
                $this->db->where('c.expiry_date <=', date('Y-m-d', strtotime('+90 days')));
            } elseif ($filters['status'] === 'expiring_90') {
                $this->db->where('c.expiry_date >=', $today);
                $this->db->where('c.expiry_date <=', date('Y-m-d', strtotime('+90 days')));
            } elseif ($filters['status'] === 'active') {
                $this->db->where('c.expiry_date >', date('Y-m-d', strtotime('+90 days')));
            }
        }

        $this->db->order_by('c.expiry_date', 'ASC');
        return $this->db->get()->result_array();
    }

    public function get_by_id($id)
    {
        return $this->db
            ->select('c.*, e.name AS employee_name, e.nip, e.unit_id, s.name AS scheme_name, a.original_name AS attachment_name')
            ->from('certifications c')
            ->join('employees e', 'e.id = c.employee_id', 'inner')
            ->join('certification_schemes s', 's.id = c.scheme_id', 'inner')
            ->join('attachments a', 'a.id = c.attachment_id', 'left')
            ->where('c.id', $id)
            ->get()
            ->row_array();
    }

    public function get_by_employee($employee_id)
    {
        return $this->db
            ->select('c.*, s.name AS scheme_name, s.code AS scheme_code, a.original_name AS attachment_name')
            ->from('certifications c')
            ->join('certification_schemes s', 's.id = c.scheme_id', 'inner')
            ->join('attachments a', 'a.id = c.attachment_id', 'left')
            ->where('c.employee_id', $employee_id)
            ->order_by('c.expiry_date', 'ASC')
            ->get()
            ->result_array();
    }

    public function get_renewals($cert_id)
    {
        return $this->db
            ->where('certification_id', $cert_id)
            ->order_by('renewed_at', 'DESC')
            ->get('certification_renewals')
            ->result_array();
    }

    public function get_summary_counts()
    {
        $today = date('Y-m-d');
        $d30 = date('Y-m-d', strtotime('+30 days'));
        $d90 = date('Y-m-d', strtotime('+90 days'));

        $row = $this->db
            ->select("
                COUNT(*) AS total,
                SUM(CASE WHEN expiry_date < " . $this->db->escape($today) . " THEN 1 ELSE 0 END) AS expired,
                SUM(CASE WHEN expiry_date >= " . $this->db->escape($today) . " AND expiry_date <= " . $this->db->escape($d30) . " THEN 1 ELSE 0 END) AS critical,
                SUM(CASE WHEN expiry_date > " . $this->db->escape($d30) . " AND expiry_date <= " . $this->db->escape($d90) . " THEN 1 ELSE 0 END) AS warning,
                SUM(CASE WHEN expiry_date > " . $this->db->escape($d90) . " THEN 1 ELSE 0 END) AS active
            ", FALSE)
            ->get('certifications')
            ->row_array();

        return array(
            'total'    => (int) ($row['total'] ?? 0),
            'expired'  => (int) ($row['expired'] ?? 0),
            'critical' => (int) ($row['critical'] ?? 0),
            'warning'  => (int) ($row['warning'] ?? 0),
            'active'   => (int) ($row['active'] ?? 0),
        );
    }

    public function create($data)
    {
        $this->db->insert('certifications', $data);
        return $this->db->affected_rows() > 0;
    }

    public function renew($cert_id, $new_data, $renewal_log)
    {
        $this->db->trans_start();
        $this->db->where('id', $cert_id)->update('certifications', $new_data);
        $this->db->insert('certification_renewals', $renewal_log);
        $this->db->trans_complete();
        return $this->db->trans_status();
    }

    public function update_attachment($cert_id, $attachment_id)
    {
        return $this->db
            ->where('id', $cert_id)
            ->update('certifications', array('attachment_id' => $attachment_id));
    }

    public function delete($cert_id)
    {
        return $this->db->where('id', $cert_id)->delete('certifications');
    }
}
