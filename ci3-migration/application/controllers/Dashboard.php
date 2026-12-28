<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Dashboard extends MY_Controller
{
    public function __construct()
    {
        parent::__construct();
        $this->load->model(array('Unit_model', 'Employee_model', 'Certification_model', 'Sk_organ_model'));
    }

    public function index()
    {
        $group_filter = trim((string) $this->input->get('group', TRUE));
        $cert_stats = $this->Certification_model->get_summary_counts();
        $sk_evaluations = $this->Sk_organ_model->get_all_evaluated();
        $units = $this->Unit_model->get_all();
        if ($group_filter !== '') {
            $units = array_values(array_filter($units, function ($u) use ($group_filter) {
                return $u['unit_group'] === $group_filter;
            }));
        }

        $all_certs = $this->Certification_model->get_filtered();
        $cert_count_by_unit = array();
        $expired_by_unit = array();
        $warning_by_unit = array();
        $attention_certs = array();

        foreach ($all_certs as $c) {
            $uid = $c['unit_id'];
            $cert_count_by_unit[$uid] = ($cert_count_by_unit[$uid] ?? 0) + 1;
            $st = validity_status($c['expiry_date']);
            if ($st === 'expired') {
                $expired_by_unit[$uid] = ($expired_by_unit[$uid] ?? 0) + 1;
                $attention_certs[] = $c;
            } elseif ($st === 'critical' || $st === 'warning') {
                $warning_by_unit[$uid] = ($warning_by_unit[$uid] ?? 0) + 1;
                $attention_certs[] = $c;
            }
        }

        $sk_compliant = 0;
        $sk_non_compliant = 0;
        foreach ($sk_evaluations as $ev) {
            if ($ev['compliance_status'] === 'compliant') $sk_compliant++;
            if ($ev['compliance_status'] === 'non_compliant') $sk_non_compliant++;
        }

        $data = array(
            'cert_stats'         => $cert_stats,
            'total_employees'    => $this->Employee_model->count_filtered(),
            'total_units'        => count($this->Unit_model->get_all()),
            'unit_groups'        => $this->Unit_model->get_groups(),
            'selected_group'     => $group_filter,
            'units'              => $units,
            'cert_count_by_unit' => $cert_count_by_unit,
            'expired_by_unit'    => $expired_by_unit,
            'warning_by_unit'    => $warning_by_unit,
            'attention_certs'    => array_slice($attention_certs, 0, 8),
            'sk_total'           => count($sk_evaluations),
            'sk_compliant'       => $sk_compliant,
            'sk_non_compliant'   => $sk_non_compliant,
        );

        $this->render('dashboard/index', $data, 'dashboard', 'Ringkasan Kepatuhan', 'Beranda / Ringkasan');
    }
}
