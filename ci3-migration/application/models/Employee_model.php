<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Employee_model extends CI_Model
{
    public function get_filtered($filters = array(), $limit = 50, $offset = 0)
    {
        $this->apply_filters($filters);
        $this->db->select('e.*, u.name AS unit_name, u.code AS unit_code, COUNT(DISTINCT c.id) AS cert_count', FALSE);
        $this->db->from('employees e');
        $this->db->join('units u', 'u.id = e.unit_id', 'left');
        $this->db->join('certifications c', 'c.employee_id = e.id', 'left');
        $this->db->group_by('e.id');
        $this->db->order_by('e.name', 'ASC');
        if ($limit > 0) {
            $this->db->limit((int) $limit, (int) $offset);
        }
        return $this->db->get()->result_array();
    }

    public function count_filtered($filters = array())
    {
        $this->apply_filters($filters);
        $this->db->from('employees e');
        $this->db->join('units u', 'u.id = e.unit_id', 'left');
        return (int) $this->db->count_all_results();
    }

    private function apply_filters($filters)
    {
        if (!empty($filters['q'])) {
            $this->db->group_start();
            $this->db->like('e.name', $filters['q']);
            $this->db->or_like('e.nip', $filters['q']);
            $this->db->or_like('e.position', $filters['q']);
            $this->db->or_like('e.department', $filters['q']);
            $this->db->group_end();
        }
        if (!empty($filters['unit_id'])) {
            $this->db->where('e.unit_id', $filters['unit_id']);
        }
        if (!empty($filters['unit_group'])) {
            $this->db->where('u.unit_group', $filters['unit_group']);
        }
        if (!empty($filters['grade'])) {
            $this->db->where('e.grade', $filters['grade']);
        }
        if (!empty($filters['status'])) {
            $this->db->where('e.employment_status', $filters['status']);
        }
    }

    public function get_by_id($id)
    {
        return $this->db
            ->select('e.*, u.name AS unit_name, u.code AS unit_code, u.unit_group AS unit_group_name')
            ->from('employees e')
            ->join('units u', 'u.id = e.unit_id', 'left')
            ->where('e.id', $id)
            ->get()
            ->row_array();
    }

    public function get_by_unit($unit_id)
    {
        return $this->db
            ->select('id, nip, name, position, grade, level, job_function, department')
            ->from('employees')
            ->where('unit_id', $unit_id)
            ->order_by('name', 'ASC')
            ->get()
            ->result_array();
    }

    public function get_concurrent_positions($employee_id)
    {
        return $this->db
            ->where('employee_id', $employee_id)
            ->get('employee_concurrent_positions')
            ->result_array();
    }

    public function get_distinct_values($column)
    {
        $allowed = array('grade', 'employment_status');
        if (!in_array($column, $allowed, TRUE)) {
            return array();
        }
        $rows = $this->db
            ->distinct()
            ->select($column)
            ->where($column . ' !=', '')
            ->order_by($column, 'ASC')
            ->get('employees')
            ->result_array();
        return array_column($rows, $column);
    }

    public function create($data)
    {
        $this->db->insert('employees', $data);
        return $this->db->affected_rows() > 0;
    }

    public function update_avatar($employee_id, $avatar_path)
    {
        return $this->db
            ->where('id', $employee_id)
            ->update('employees', array('avatar_path' => $avatar_path));
    }
}
