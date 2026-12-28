<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Unit_model extends CI_Model
{
    public function get_all()
    {
        return $this->db
            ->select('u.*, COUNT(DISTINCT e.id) AS employee_count', FALSE)
            ->from('units u')
            ->join('employees e', 'e.unit_id = u.id', 'left')
            ->group_by('u.id')
            ->order_by('employee_count', 'DESC')
            ->order_by('u.name', 'ASC')
            ->get()
            ->result_array();
    }

    public function get_groups()
    {
        $rows = $this->db
            ->distinct()
            ->select('unit_group')
            ->order_by('unit_group', 'ASC')
            ->get('units')
            ->result_array();
        return array_column($rows, 'unit_group');
    }

    public function get_by_id($unit_id)
    {
        return $this->db
            ->where('id', $unit_id)
            ->get('units')
            ->row_array();
    }
}
