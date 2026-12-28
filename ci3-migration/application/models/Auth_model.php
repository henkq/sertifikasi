<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Auth_model extends CI_Model
{
    public function count_users()
    {
        return (int) $this->db->count_all('users');
    }

    public function get_by_id($id)
    {
        return $this->db
            ->select('id, email, full_name, role, created_at')
            ->where('id', (int) $id)
            ->get('users')
            ->row_array();
    }

    public function get_by_email($email)
    {
        return $this->db
            ->where('email', strtolower(trim($email)))
            ->get('users')
            ->row_array();
    }

    public function create_user($email, $full_name, $password, $role = 'admin')
    {
        $this->db->insert('users', array(
            'email'         => strtolower(trim($email)),
            'full_name'     => trim($full_name),
            'password_hash' => password_hash($password, PASSWORD_BCRYPT),
            'role'          => $role === 'viewer' ? 'viewer' : 'admin',
        ));
        return (int) $this->db->insert_id();
    }
}
