<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Sk_organ_model extends CI_Model
{
    public function get_templates_with_roles()
    {
        $templates = $this->db
            ->order_by('sort_order', 'ASC')
            ->get('master_organ_templates')
            ->result_array();

        $roles = $this->db
            ->order_by('sort_order', 'ASC')
            ->get('master_organ_roles')
            ->result_array();

        $by_tpl = array();
        foreach ($roles as $r) {
            $by_tpl[$r['template_id']][] = $r;
        }

        foreach ($templates as &$t) {
            $t['roles'] = isset($by_tpl[$t['id']]) ? $by_tpl[$t['id']] : array();
        }
        return $templates;
    }

    public function get_role_rule($organ_type, $role_title)
    {
        return $this->db
            ->select('r.*')
            ->from('master_organ_roles r')
            ->join('master_organ_templates t', 't.id = r.template_id', 'inner')
            ->where('LOWER(t.name)', strtolower(trim($organ_type)))
            ->where('LOWER(r.role_title)', strtolower(trim($role_title)))
            ->get()
            ->row_array();
    }

    public function get_all_evaluated($organ_type_filter = NULL)
    {
        if (!empty($organ_type_filter)) {
            $this->db->where('d.organ_type', $organ_type_filter);
        }
        $decrees = $this->db
            ->select('d.*, u.name AS unit_name, u.code AS unit_code, a.original_name AS attachment_name')
            ->from('sk_decrees d')
            ->join('units u', 'u.id = d.unit_id', 'left')
            ->join('attachments a', 'a.id = d.attachment_id', 'left')
            ->order_by('d.expiry_date', 'ASC')
            ->get()
            ->result_array();

        $results = array();
        foreach ($decrees as $d) {
            $results[] = $this->evaluate_decree($d);
        }
        return $results;
    }

    public function get_detail_evaluated($sk_id)
    {
        $decree = $this->db
            ->select('d.*, u.name AS unit_name, u.code AS unit_code, a.original_name AS attachment_name')
            ->from('sk_decrees d')
            ->join('units u', 'u.id = d.unit_id', 'left')
            ->join('attachments a', 'a.id = d.attachment_id', 'left')
            ->where('d.id', $sk_id)
            ->get()
            ->row_array();

        if (!$decree) return NULL;
        return $this->evaluate_decree($decree);
    }

    public function evaluate_decree($decree)
    {
        $members = $this->db
            ->select('m.*, e.name AS employee_name, e.nip, e.position, e.unit_id AS emp_unit_id, e.avatar_path, s.name AS scheme_name, s.code AS scheme_code')
            ->from('sk_members m')
            ->join('employees e', 'e.id = m.employee_id', 'left')
            ->join('certification_schemes s', 's.id = m.required_scheme_id', 'left')
            ->where('m.sk_id', $decree['id'])
            ->get()
            ->result_array();

        $sk_days = days_remaining($decree['expiry_date']);
        $sk_status = validity_status($decree['expiry_date']);

        $required_count = 0;
        $fulfilled_count = 0;
        $missing_or_expired = 0;
        $warning_count = 0;
        $cross_unit_count = 0;

        foreach ($members as &$m) {
            $is_cross_unit = (!empty($m['emp_unit_id']) && $m['emp_unit_id'] !== $decree['unit_id']);
            $m['is_cross_unit'] = $is_cross_unit;
            if ($is_cross_unit) $cross_unit_count++;

            if (empty($m['required_scheme_id'])) {
                $m['cert_status'] = 'not_required';
                $m['days_remaining'] = NULL;
                $m['matching_cert'] = NULL;
                $m['meets_requirement'] = (!empty($m['employee_name']) && !$is_cross_unit);
                continue;
            }

            $required_count++;
            $best_cert = $this->db
                ->where('employee_id', $m['employee_id'])
                ->where('scheme_id', $m['required_scheme_id'])
                ->order_by('expiry_date', 'DESC')
                ->limit(1)
                ->get('certifications')
                ->row_array();

            if (!$best_cert) {
                $m['cert_status'] = 'missing';
                $m['days_remaining'] = NULL;
                $m['matching_cert'] = NULL;
                $m['meets_requirement'] = FALSE;
                $missing_or_expired++;
                continue;
            }

            $status = validity_status($best_cert['expiry_date']);
            $m['cert_status'] = $status;
            $m['days_remaining'] = days_remaining($best_cert['expiry_date']);
            $m['matching_cert'] = $best_cert;
            $m['meets_requirement'] = ($status !== 'expired' && !$is_cross_unit);

            if ($m['meets_requirement']) $fulfilled_count++;
            if ($status === 'expired') $missing_or_expired++;
            if ($status === 'critical' || $status === 'warning') $warning_count++;
        }

        $compliance = 'compliant';
        if ($sk_status === 'expired' || $missing_or_expired > 0 || $cross_unit_count > 0) {
            $compliance = 'non_compliant';
        } elseif ($sk_status === 'critical' || $sk_status === 'warning' || $warning_count > 0) {
            $compliance = 'attention';
        }

        return array(
            'decree'               => $decree,
            'sk_status'            => $sk_status,
            'sk_days_remaining'    => $sk_days,
            'members'              => $members,
            'required_roles_count' => $required_count,
            'fulfilled_roles_count'=> $fulfilled_count,
            'missing_or_expired'   => $missing_or_expired,
            'warning_cert_count'   => $warning_count,
            'cross_unit_count'     => $cross_unit_count,
            'compliance_status'    => $compliance,
        );
    }

    public function create_decree($decree_data, $members_data = array())
    {
        $this->db->trans_start();
        $this->db->insert('sk_decrees', $decree_data);
        foreach ($members_data as $member) {
            $this->db->insert('sk_members', $member);
        }
        $this->db->trans_complete();
        return $this->db->trans_status();
    }

    public function renew_decree($sk_id, $update_data)
    {
        return $this->db->where('id', $sk_id)->update('sk_decrees', $update_data);
    }

    public function update_attachment($sk_id, $attachment_id)
    {
        return $this->db
            ->where('id', $sk_id)
            ->update('sk_decrees', array('attachment_id' => $attachment_id, 'last_updated' => date('Y-m-d')));
    }

    public function add_member($sk_id, $member_data)
    {
        $this->db->trans_start();
        $this->db->insert('sk_members', $member_data);
        $this->db->where('id', $sk_id)->update('sk_decrees', array('last_updated' => date('Y-m-d')));
        $this->db->trans_complete();
        return $this->db->trans_status();
    }

    public function remove_member($sk_id, $member_id)
    {
        $this->db->trans_start();
        $this->db->where('id', $member_id)->where('sk_id', $sk_id)->delete('sk_members');
        $this->db->where('id', $sk_id)->update('sk_decrees', array('last_updated' => date('Y-m-d')));
        $this->db->trans_complete();
        return $this->db->trans_status();
    }

    public function get_members_by_sk($sk_id)
    {
        return $this->db->where('sk_id', $sk_id)->get('sk_members')->result_array();
    }
}
