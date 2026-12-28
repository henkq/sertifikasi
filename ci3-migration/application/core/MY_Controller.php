<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class MY_Controller extends CI_Controller
{
    /** @var array|null */
    protected $current_user = NULL;

    public function __construct()
    {
        parent::__construct();
        $this->load->model('Auth_model');

        // Jika belum ada akun admin sama sekali, arahkan ke setup perdana
        if ($this->Auth_model->count_users() === 0) {
            redirect('setup');
            exit;
        }

        $user_id = $this->session->userdata('user_id');
        if (!$user_id) {
            redirect('login');
            exit;
        }

        $user = $this->Auth_model->get_by_id((int) $user_id);
        if (!$user) {
            $this->session->sess_destroy();
            redirect('login');
            exit;
        }

        $this->current_user = $user;
    }

    protected function render($view, $data = array(), $active_tab = 'dashboard', $title = 'Sertika', $breadcrumb = '')
    {
        $data['current_user'] = $this->current_user;
        $data['active_tab'] = $active_tab;
        $data['page_title'] = $title;
        $data['breadcrumb'] = $breadcrumb;

        $this->load->view('layouts/header', $data);
        $this->load->view($view, $data);
        $this->load->view('layouts/footer', $data);
    }

    protected function require_admin()
    {
        if (!$this->current_user || $this->current_user['role'] !== 'admin') {
            show_error('Akses ditolak. Diperlukan hak pengelola (admin).', 403);
            exit;
        }
    }

    protected function handle_upload_document($field_name = 'attachment')
    {
        if (empty($_FILES[$field_name]['name'])) {
            return array('ok' => TRUE, 'attachment_id' => NULL);
        }

        $upload_dir = FCPATH . 'uploads' . DIRECTORY_SEPARATOR . 'documents' . DIRECTORY_SEPARATOR;
        if (!is_dir($upload_dir)) {
            mkdir($upload_dir, 0750, TRUE);
        }

        $config = array(
            'upload_path'      => $upload_dir,
            'allowed_types'    => 'pdf|jpg|jpeg|png',
            'max_size'         => 5120, // 5 MB
            'encrypt_name'     => TRUE,
            'file_ext_tolower' => TRUE,
        );

        $this->load->library('upload', $config);
        $this->upload->initialize($config);

        if (!$this->upload->do_upload($field_name)) {
            return array('ok' => FALSE, 'error' => strip_tags($this->upload->display_errors('', '')));
        }

        $file = $this->upload->data();
        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($file['full_path']);
        $allowed_mimes = array('application/pdf', 'image/jpeg', 'image/png');

        if (!in_array($mime, $allowed_mimes, TRUE)) {
            @unlink($file['full_path']);
            return array('ok' => FALSE, 'error' => 'Format file tidak diizinkan (gunakan PDF, JPG, atau PNG).');
        }

        $this->db->insert('attachments', array(
            'stored_name'   => $file['file_name'],
            'original_name' => basename($file['client_name']),
            'mime_type'     => $mime,
            'size_bytes'    => (int) round($file['file_size'] * 1024),
            'uploaded_at'   => date('Y-m-d'),
        ));

        return array('ok' => TRUE, 'attachment_id' => (int) $this->db->insert_id());
    }
}
