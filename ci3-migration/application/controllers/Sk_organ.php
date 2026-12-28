<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Sk_organ extends MY_Controller
{
    public function __construct()
    {
        parent::__construct();
        $this->load->model(array('Sk_organ_model', 'Unit_model', 'Employee_model', 'Certification_model'));
    }

    public function index()
    {
        $organ_type = trim((string) $this->input->get('organ_type', TRUE));
        $data = array(
            'evaluations'       => $this->Sk_organ_model->get_all_evaluated($organ_type !== '' ? $organ_type : NULL),
            'templates'         => $this->Sk_organ_model->get_templates_with_roles(),
            'units'             => $this->Unit_model->get_all(),
            'schemes'           => $this->Certification_model->get_schemes(),
            'selected_organ'    => $organ_type,
        );

        $this->render('sk_organ/index', $data, 'sk_organ', 'SK Organ Pengelola Unit', 'Tata Kelola / SK Organ Unit');
    }

    public function detail($sk_id)
    {
        $eval = $this->Sk_organ_model->get_detail_evaluated($sk_id);
        if (!$eval) {
            show_404();
            return;
        }

        $organ_key = $eval['decree']['organ_type'] ?: $eval['decree']['organ_name'];
        $templates = $this->Sk_organ_model->get_templates_with_roles();
        $active_template = NULL;
        foreach ($templates as $t) {
            if (strtolower($t['name']) === strtolower($organ_key)) {
                $active_template = $t;
                break;
            }
        }

        $data = array(
            'eval'            => $eval,
            'active_template' => $active_template,
            'unit_employees'  => $this->Employee_model->get_by_unit($eval['decree']['unit_id']),
            'schemes'         => $this->Certification_model->get_schemes(),
        );

        $this->render('sk_organ/detail', $data, 'sk_organ', 'Detail SK Organ', 'Tata Kelola / SK Organ Unit / Detail');
    }

    // Endpoint JSON untuk dropdown karyawan terbatas strictly pada unit terpilih
    public function employees_by_unit($unit_id)
    {
        $employees = $this->Employee_model->get_by_unit($unit_id);
        $this->output
            ->set_content_type('application/json', 'utf-8')
            ->set_output(json_encode($employees));
    }

    public function store()
    {
        $this->require_admin();
        $this->form_validation->set_rules('sk_number', 'Nomor SK', 'required|trim|max_length[120]');
        $this->form_validation->set_rules('organ_type', 'Jenis Organ SK', 'required|trim|max_length[180]');
        $this->form_validation->set_rules('unit_id', 'Unit Kerja', 'required|trim');
        $this->form_validation->set_rules('issued_by', 'Diterbitkan Oleh', 'required|trim|max_length[180]');
        $this->form_validation->set_rules('issue_date', 'Tanggal Terbit', 'required|trim');
        $this->form_validation->set_rules('expiry_date', 'Tanggal Berakhir', 'required|trim');

        if (!$this->form_validation->run()) {
            $this->session->set_flashdata('error', validation_errors('', ' '));
            redirect('sk-organ');
            return;
        }

        $unit_id = $this->input->post('unit_id', TRUE);
        $organ_type = $this->input->post('organ_type', TRUE);
        $role_titles = (array) $this->input->post('member_role', TRUE);
        $employee_ids = (array) $this->input->post('member_employee_id', TRUE);
        $scheme_ids = (array) $this->input->post('member_scheme_id', TRUE);

        $members_data = array();
        $sk_id = 'sk-' . time() . '-' . mt_rand(100, 999);
        $single_slot_used = array();

        for ($i = 0; $i < count($employee_ids); $i++) {
            $emp_id = trim((string) ($employee_ids[$i] ?? ''));
            $role_title = trim((string) ($role_titles[$i] ?? ''));
            $scheme_id = trim((string) ($scheme_ids[$i] ?? ''));
            if ($emp_id === '' || $role_title === '') continue;

            // Validasi ketat same-unit (tidak boleh lintas unit kerja)
            $emp = $this->Employee_model->get_by_id($emp_id);
            if (!$emp || $emp['unit_id'] !== $unit_id) {
                $this->session->set_flashdata('error', 'Penunjukan dibatalkan: personel tidak boleh lintas unit kerja.');
                redirect('sk-organ');
                return;
            }

            // Validasi aturan kardinalitas Master Organ (1 personel vs dapat > 1)
            $rule = $this->Sk_organ_model->get_role_rule($organ_type, $role_title);
            $role_key = strtolower($role_title);
            if ($rule && (int) $rule['allow_multiple'] === 0) {
                if (isset($single_slot_used[$role_key])) {
                    $this->session->set_flashdata('error', 'Jabatan ' . $role_title . ' hanya dapat diisi 1 personel.');
                    redirect('sk-organ');
                    return;
                }
                $single_slot_used[$role_key] = TRUE;
            }

            $members_data[] = array(
                'id'                 => 'm-' . time() . '-' . $i,
                'sk_id'              => $sk_id,
                'role_title'         => $role_title,
                'employee_id'        => $emp_id,
                'required_scheme_id' => $scheme_id !== '' ? $scheme_id : NULL,
            );
        }

        $upload = $this->handle_upload_document('attachment');
        if (!$upload['ok']) {
            $this->session->set_flashdata('error', $upload['error']);
            redirect('sk-organ');
            return;
        }

        $organ_name = trim((string) $this->input->post('organ_name', TRUE));
        $this->Sk_organ_model->create_decree(array(
            'id'            => $sk_id,
            'sk_number'     => $this->input->post('sk_number', TRUE),
            'organ_name'    => $organ_name !== '' ? $organ_name : $organ_type,
            'organ_type'    => $organ_type,
            'unit_id'       => $unit_id,
            'issued_by'     => $this->input->post('issued_by', TRUE),
            'issue_date'    => $this->input->post('issue_date', TRUE),
            'expiry_date'   => $this->input->post('expiry_date', TRUE),
            'legal_basis'   => trim((string) $this->input->post('legal_basis', TRUE)),
            'description'   => trim((string) $this->input->post('description', TRUE)),
            'attachment_id' => $upload['attachment_id'],
            'last_updated'  => date('Y-m-d'),
        ), $members_data);

        $this->session->set_flashdata('success', 'SK Organ baru berhasil diterbitkan.');
        redirect('sk-organ/detail/' . $sk_id);
    }

    public function add_member($sk_id)
    {
        $this->require_admin();
        $eval = $this->Sk_organ_model->get_detail_evaluated($sk_id);
        if (!$eval) {
            show_404();
            return;
        }
        $decree = $eval['decree'];

        $employee_id = trim((string) $this->input->post('employee_id', TRUE));
        $role_title = trim((string) $this->input->post('role_title', TRUE));
        $scheme_id = trim((string) $this->input->post('required_scheme_id', TRUE));

        $emp = $this->Employee_model->get_by_id($employee_id);
        if (!$emp) {
            $this->session->set_flashdata('error', 'Data karyawan tidak ditemukan.');
            redirect('sk-organ/detail/' . $sk_id);
            return;
        }

        // Proteksi lintas unit kerja di sisi server
        if ($emp['unit_id'] !== $decree['unit_id']) {
            $this->session->set_flashdata('error', 'Tidak dapat menambahkan karyawan lintas unit kerja.');
            redirect('sk-organ/detail/' . $sk_id);
            return;
        }

        $organ_type = $decree['organ_type'] ?: $decree['organ_name'];
        $rule = $this->Sk_organ_model->get_role_rule($organ_type, $role_title);
        $existing = $this->Sk_organ_model->get_members_by_sk($sk_id);

        if ($rule && (int) $rule['allow_multiple'] === 0) {
            foreach ($existing as $ex) {
                if (strtolower($ex['role_title']) === strtolower($role_title)) {
                    $this->session->set_flashdata('error', 'Jabatan ' . $role_title . ' hanya dapat diisi oleh 1 personel.');
                    redirect('sk-organ/detail/' . $sk_id);
                    return;
                }
            }
        }

        foreach ($existing as $ex) {
            if ($ex['employee_id'] === $employee_id && strtolower($ex['role_title']) === strtolower($role_title)) {
                $this->session->set_flashdata('error', $emp['name'] . ' sudah ditunjuk pada jabatan ' . $role_title . '.');
                redirect('sk-organ/detail/' . $sk_id);
                return;
            }
        }

        $this->Sk_organ_model->add_member($sk_id, array(
            'id'                 => 'm-' . time() . '-' . mt_rand(10, 99),
            'sk_id'              => $sk_id,
            'role_title'         => $role_title,
            'employee_id'        => $employee_id,
            'required_scheme_id' => $scheme_id !== '' ? $scheme_id : NULL,
        ));

        $this->session->set_flashdata('success', 'Personel berhasil ditambahkan ke susunan SK.');
        redirect('sk-organ/detail/' . $sk_id);
    }

    public function remove_member($sk_id, $member_id)
    {
        $this->require_admin();
        if ($this->input->method() !== 'post') {
            show_error('Metode tidak diizinkan.', 405);
            return;
        }
        $this->Sk_organ_model->remove_member($sk_id, $member_id);
        $this->session->set_flashdata('success', 'Personel dihapus dari susunan SK.');
        redirect('sk-organ/detail/' . $sk_id);
    }

    public function renew($sk_id)
    {
        $this->require_admin();
        $upload = $this->handle_upload_document('attachment');
        if (!$upload['ok']) {
            $this->session->set_flashdata('error', $upload['error']);
            redirect('sk-organ/detail/' . $sk_id);
            return;
        }
        $update = array(
            'sk_number'    => trim((string) $this->input->post('sk_number', TRUE)),
            'issue_date'   => trim((string) $this->input->post('issue_date', TRUE)),
            'expiry_date'  => trim((string) $this->input->post('expiry_date', TRUE)),
            'last_updated' => date('Y-m-d'),
        );
        if ($upload['attachment_id'] !== NULL) {
            $update['attachment_id'] = $upload['attachment_id'];
        }
        $this->Sk_organ_model->renew_decree($sk_id, $update);
        $this->session->set_flashdata('success', 'Nomor dan masa berlaku SK berhasil diperbarui.');
        redirect('sk-organ/detail/' . $sk_id);
    }

    public function upload_attachment($sk_id)
    {
        $this->require_admin();
        $upload = $this->handle_upload_document('attachment');
        if (!$upload['ok'] || $upload['attachment_id'] === NULL) {
            $this->session->set_flashdata('error', $upload['error'] ?? 'Pilih berkas SK.');
            redirect('sk-organ/detail/' . $sk_id);
            return;
        }
        $this->Sk_organ_model->update_attachment($sk_id, $upload['attachment_id']);
        $this->session->set_flashdata('success', 'Lampiran berkas SK diperbarui.');
        redirect('sk-organ/detail/' . $sk_id);
    }
}
