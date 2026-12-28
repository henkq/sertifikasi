<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Certifications extends MY_Controller
{
    public function __construct()
    {
        parent::__construct();
        $this->load->model(array('Certification_model', 'Unit_model', 'Employee_model'));
    }

    public function index()
    {
        $filters = array(
            'q'         => trim((string) $this->input->get('q', TRUE)),
            'unit_id'   => trim((string) $this->input->get('unit_id', TRUE)),
            'scheme_id' => trim((string) $this->input->get('scheme_id', TRUE)),
            'status'    => trim((string) $this->input->get('status', TRUE)),
        );

        $data = array(
            'filters'        => $filters,
            'certifications' => $this->Certification_model->get_filtered($filters),
            'units'          => $this->Unit_model->get_all(),
            'schemes'        => $this->Certification_model->get_schemes(),
            'employees'      => $this->Employee_model->get_filtered(array(), 0, 0),
        );

        $this->render('certifications/index', $data, 'certifications', 'Monitoring Sertifikasi', 'Monitoring / Sertifikasi Keahlian');
    }

    public function store()
    {
        $this->require_admin();
        $this->form_validation->set_rules('employee_id', 'Karyawan', 'required|trim');
        $this->form_validation->set_rules('scheme_id', 'Skema Sertifikasi', 'required|trim');
        $this->form_validation->set_rules('certificate_number', 'No. Sertifikat', 'required|trim|max_length[120]');
        $this->form_validation->set_rules('issuer', 'Lembaga Penerbit', 'required|trim|max_length[180]');
        $this->form_validation->set_rules('issue_date', 'Tanggal Terbit', 'required|trim');
        $this->form_validation->set_rules('expiry_date', 'Tanggal Berakhir', 'required|trim');

        if (!$this->form_validation->run()) {
            $this->session->set_flashdata('error', validation_errors('', ' '));
            redirect('sertifikasi');
            return;
        }

        $upload = $this->handle_upload_document('attachment');
        if (!$upload['ok']) {
            $this->session->set_flashdata('error', $upload['error']);
            redirect('sertifikasi');
            return;
        }

        $cert_id = 'cert-' . time() . '-' . mt_rand(100, 999);
        $this->Certification_model->create(array(
            'id'                 => $cert_id,
            'employee_id'        => $this->input->post('employee_id', TRUE),
            'scheme_id'          => $this->input->post('scheme_id', TRUE),
            'certificate_number' => $this->input->post('certificate_number', TRUE),
            'issuer'             => $this->input->post('issuer', TRUE),
            'issue_date'         => $this->input->post('issue_date', TRUE),
            'expiry_date'        => $this->input->post('expiry_date', TRUE),
            'notes'              => $this->input->post('notes', TRUE),
            'attachment_id'      => $upload['attachment_id'],
        ));

        $this->session->set_flashdata('success', 'Sertifikasi baru berhasil dicatat.');
        redirect('sertifikasi');
    }

    public function renew($cert_id)
    {
        $this->require_admin();
        $existing = $this->Certification_model->get_by_id($cert_id);
        if (!$existing) {
            show_404();
            return;
        }

        $this->form_validation->set_rules('certificate_number', 'No. Sertifikat Baru', 'required|trim|max_length[120]');
        $this->form_validation->set_rules('issue_date', 'Tanggal Terbit', 'required|trim');
        $this->form_validation->set_rules('expiry_date', 'Tanggal Berakhir', 'required|trim');
        $this->form_validation->set_rules('issuer', 'Penerbit', 'required|trim|max_length[180]');

        if (!$this->form_validation->run()) {
            $this->session->set_flashdata('error', validation_errors('', ' '));
            redirect('sertifikasi');
            return;
        }

        $upload = $this->handle_upload_document('attachment');
        if (!$upload['ok']) {
            $this->session->set_flashdata('error', $upload['error']);
            redirect('sertifikasi');
            return;
        }

        $new_data = array(
            'certificate_number' => $this->input->post('certificate_number', TRUE),
            'issue_date'         => $this->input->post('issue_date', TRUE),
            'expiry_date'        => $this->input->post('expiry_date', TRUE),
            'issuer'             => $this->input->post('issuer', TRUE),
        );
        if ($upload['attachment_id'] !== NULL) {
            $new_data['attachment_id'] = $upload['attachment_id'];
        }

        $renewal_log = array(
            'certification_id'   => $cert_id,
            'renewed_at'         => date('Y-m-d'),
            'previous_expiry'    => $existing['expiry_date'],
            'new_expiry'         => $new_data['expiry_date'],
            'certificate_number' => $new_data['certificate_number'],
            'note'               => trim((string) $this->input->post('note', TRUE)),
        );

        $this->Certification_model->renew($cert_id, $new_data, $renewal_log);
        $this->session->set_flashdata('success', 'Masa berlaku sertifikat berhasil diperpanjang.');
        redirect('sertifikasi');
    }

    public function upload_attachment($cert_id)
    {
        $this->require_admin();
        $existing = $this->Certification_model->get_by_id($cert_id);
        if (!$existing) {
            show_404();
            return;
        }
        $upload = $this->handle_upload_document('attachment');
        if (!$upload['ok'] || $upload['attachment_id'] === NULL) {
            $this->session->set_flashdata('error', $upload['error'] ?? 'Pilih berkas lampiran terlebih dahulu.');
            redirect('sertifikasi');
            return;
        }
        $this->Certification_model->update_attachment($cert_id, $upload['attachment_id']);
        $this->session->set_flashdata('success', 'Lampiran sertifikasi berhasil diperbarui.');
        redirect('sertifikasi');
    }

    public function delete($cert_id)
    {
        $this->require_admin();
        if ($this->input->method() !== 'post') {
            show_error('Metode tidak diizinkan.', 405);
            return;
        }
        $this->Certification_model->delete($cert_id);
        $this->session->set_flashdata('success', 'Data sertifikasi dihapus.');
        redirect('sertifikasi');
    }
}
