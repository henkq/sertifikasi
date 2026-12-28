<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Auth extends CI_Controller
{
    public function __construct()
    {
        parent::__construct();
        $this->load->model('Auth_model');
    }

    public function setup()
    {
        // Hanya aktif sekali saat tabel users masih kosong
        if ($this->Auth_model->count_users() > 0) {
            redirect('login');
            return;
        }

        $data['error'] = NULL;
        if ($this->input->method() === 'post') {
            $this->form_validation->set_rules('full_name', 'Nama Lengkap', 'required|trim|min_length[3]|max_length[150]');
            $this->form_validation->set_rules('email', 'Email', 'required|trim|valid_email|max_length[190]');
            $this->form_validation->set_rules('password', 'Kata Sandi', 'required|min_length[8]');
            $this->form_validation->set_rules('password_confirm', 'Konfirmasi Sandi', 'required|matches[password]');

            if ($this->form_validation->run()) {
                $user_id = $this->Auth_model->create_user(
                    $this->input->post('email', TRUE),
                    $this->input->post('full_name', TRUE),
                    $this->input->post('password', FALSE),
                    'admin'
                );
                $this->session->sess_regenerate(TRUE);
                $this->session->set_userdata('user_id', $user_id);
                redirect('dashboard');
                return;
            }
            $data['error'] = validation_errors('', ' ');
        }

        $this->load->view('auth/setup', $data);
    }

    public function login()
    {
        if ($this->Auth_model->count_users() === 0) {
            redirect('setup');
            return;
        }
        if ($this->session->userdata('user_id')) {
            redirect('dashboard');
            return;
        }

        $data['error'] = NULL;
        if ($this->input->method() === 'post') {
            $email = trim((string) $this->input->post('email', TRUE));
            $password = (string) $this->input->post('password', FALSE);

            $user = $this->Auth_model->get_by_email($email);
            if ($user && password_verify($password, $user['password_hash'])) {
                $this->session->sess_regenerate(TRUE);
                $this->session->set_userdata('user_id', (int) $user['id']);
                redirect('dashboard');
                return;
            }
            $data['error'] = 'Email atau kata sandi tidak sesuai.';
        }

        $this->load->view('auth/login', $data);
    }

    public function logout()
    {
        $this->session->sess_destroy();
        redirect('login');
    }
}
