<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Employees extends MY_Controller
{
    public function __construct()
    {
        parent::__construct();
        $this->load->model(array('Employee_model', 'Unit_model', 'Certification_model'));
    }

    public function index()
    {
        $filters = array(
            'q'          => trim((string) $this->input->get('q', TRUE)),
            'unit_group' => trim((string) $this->input->get('unit_group', TRUE)),
            'unit_id'    => trim((string) $this->input->get('unit_id', TRUE)),
            'grade'      => trim((string) $this->input->get('grade', TRUE)),
            'status'     => trim((string) $this->input->get('status', TRUE)),
        );

        $page = max(1, (int) $this->input->get('page'));
        $per_page = 50;
        $total = $this->Employee_model->count_filtered($filters);
        $offset = ($page - 1) * $per_page;

        $data = array(
            'filters'     => $filters,
            'employees'   => $this->Employee_model->get_filtered($filters, $per_page, $offset),
            'total'       => $total,
            'page'        => $page,
            'total_pages' => max(1, (int) ceil($total / $per_page)),
            'units'       => $this->Unit_model->get_all(),
            'unit_groups' => $this->Unit_model->get_groups(),
            'grades'      => $this->Employee_model->get_distinct_values('grade'),
            'statuses'    => $this->Employee_model->get_distinct_values('employment_status'),
        );

        $this->render('employees/index', $data, 'employees', 'Data Karyawan & Kompetensi', 'Master Data / Karyawan');
    }

    public function detail($employee_id)
    {
        $employee = $this->Employee_model->get_by_id($employee_id);
        if (!$employee) {
            show_404();
            return;
        }
        $data = array(
            'employee'       => $employee,
            'concurrent'     => $this->Employee_model->get_concurrent_positions($employee_id),
            'certifications' => $this->Certification_model->get_by_employee($employee_id),
            'schemes'        => $this->Certification_model->get_schemes(),
        );
        $this->render('employees/detail', $data, 'employees', $employee['name'], 'Master Data / Karyawan / Detail');
    }

    public function store()
    {
        $this->require_admin();
        $this->form_validation->set_rules('nip', 'NPP', 'required|trim|max_length[40]');
        $this->form_validation->set_rules('name', 'Nama Lengkap', 'required|trim|max_length[180]');
        $this->form_validation->set_rules('unit_id', 'Unit Kerja', 'required|trim');
        $this->form_validation->set_rules('position', 'Jabatan', 'required|trim|max_length[200]');

        if (!$this->form_validation->run()) {
            $this->session->set_flashdata('error', validation_errors('', ' '));
            redirect('karyawan');
            return;
        }

        $nip = trim((string) $this->input->post('nip', TRUE));
        $id = 'emp-' . preg_replace('/[^a-zA-Z0-9_-]/', '', $nip);
        $this->Employee_model->create(array(
            'id'                => $id,
            'nip'               => $nip,
            'name'              => $this->input->post('name', TRUE),
            'position'          => $this->input->post('position', TRUE),
            'grade'             => trim((string) $this->input->post('grade', TRUE)) ?: 'BOD-5',
            'unit_id'           => $this->input->post('unit_id', TRUE),
            'employment_status' => trim((string) $this->input->post('employment_status', TRUE)) ?: 'PKWTT',
            'email'             => trim((string) $this->input->post('email', TRUE)),
            'phone'             => trim((string) $this->input->post('phone', TRUE)),
        ));
        $this->session->set_flashdata('success', 'Karyawan berhasil ditambahkan.');
        redirect('karyawan');
    }

    public function upload_photo($employee_id)
    {
        $this->require_admin();
        $emp = $this->Employee_model->get_by_id($employee_id);
        if (!$emp) {
            show_404();
            return;
        }

        $dir = FCPATH . 'uploads' . DIRECTORY_SEPARATOR . 'photos' . DIRECTORY_SEPARATOR;
        if (!is_dir($dir)) mkdir($dir, 0750, TRUE);

        $config = array(
            'upload_path'      => $dir,
            'allowed_types'    => 'jpg|jpeg|png',
            'max_size'         => 2048,
            'encrypt_name'     => TRUE,
            'file_ext_tolower' => TRUE,
        );
        $this->load->library('upload', $config);
        $this->upload->initialize($config);

        if (!$this->upload->do_upload('photo')) {
            $this->session->set_flashdata('error', strip_tags($this->upload->display_errors('', '')));
            redirect('karyawan/detail/' . $employee_id);
            return;
        }

        $file = $this->upload->data();
        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($file['full_path']);
        if (!in_array($mime, array('image/jpeg', 'image/png'), TRUE)) {
            @unlink($file['full_path']);
            $this->session->set_flashdata('error', 'Format foto harus JPG atau PNG.');
            redirect('karyawan/detail/' . $employee_id);
            return;
        }

        $this->Employee_model->update_avatar($employee_id, $file['file_name']);
        $this->session->set_flashdata('success', 'Foto profil karyawan diperbarui.');
        redirect('karyawan/detail/' . $employee_id);
    }

    public function remove_photo($employee_id)
    {
        $this->require_admin();
        if ($this->input->method() !== 'post') {
            show_error('Metode tidak diizinkan.', 405);
            return;
        }
        $this->Employee_model->update_avatar($employee_id, NULL);
        $this->session->set_flashdata('success', 'Foto profil karyawan dihapus.');
        redirect('karyawan/detail/' . $employee_id);
    }
}
