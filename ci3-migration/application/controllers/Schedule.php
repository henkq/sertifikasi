<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Schedule extends MY_Controller
{
    public function __construct()
    {
        parent::__construct();
        $this->load->model(array('Certification_model', 'Sk_organ_model'));
    }

    public function index()
    {
        $window = trim((string) $this->input->get('window', TRUE)) ?: '90';
        $certs = $this->Certification_model->get_filtered();
        $sks = $this->Sk_organ_model->get_all_evaluated();

        $max_days = $window === 'all' ? 99999 : (int) $window;
        $items = array();

        foreach ($certs as $c) {
            $days = days_remaining($c['expiry_date']);
            if ($days <= $max_days) {
                $items[] = array(
                    'kind'        => 'cert',
                    'id'          => $c['id'],
                    'title'       => $c['scheme_name'],
                    'subtitle'    => $c['employee_name'] . ' (' . $c['nip'] . ') · ' . $c['certificate_number'],
                    'unit_name'   => $c['unit_name'],
                    'expiry_date' => $c['expiry_date'],
                    'days'        => $days,
                    'status'      => validity_status($c['expiry_date']),
                );
            }
        }

        foreach ($sks as $ev) {
            $d = $ev['decree'];
            $days = $ev['sk_days_remaining'];
            if ($days <= $max_days) {
                $items[] = array(
                    'kind'        => 'sk',
                    'id'          => $d['id'],
                    'title'       => $d['organ_name'],
                    'subtitle'    => $d['sk_number'],
                    'unit_name'   => $d['unit_name'],
                    'expiry_date' => $d['expiry_date'],
                    'days'        => $days,
                    'status'      => $ev['sk_status'],
                );
            }
        }

        usort($items, function ($a, $b) {
            return strcmp($a['expiry_date'], $b['expiry_date']);
        });

        $this->render('schedule/index', array(
            'items'  => $items,
            'window' => $window,
        ), 'schedule', 'Jadwal Jatuh Tempo', 'Monitoring / Kalender Berakhir');
    }
}
