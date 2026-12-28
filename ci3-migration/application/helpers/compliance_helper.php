<?php
defined('BASEPATH') OR exit('No direct script access allowed');

if (!function_exists('days_remaining')) {
    function days_remaining($expiry_date)
    {
        if (empty($expiry_date)) return NULL;
        $today = new DateTimeImmutable('today');
        $expiry = new DateTimeImmutable($expiry_date);
        $diff = $today->diff($expiry);
        return (int) $diff->format('%r%a');
    }
}

if (!function_exists('validity_status')) {
    function validity_status($expiry_date)
    {
        $days = days_remaining($expiry_date);
        if ($days === NULL) return 'missing';
        if ($days < 0) return 'expired';
        if ($days <= 30) return 'critical';
        if ($days <= 90) return 'warning';
        return 'active';
    }
}

if (!function_exists('validity_label')) {
    function validity_label($status)
    {
        switch ($status) {
            case 'expired': return 'Kedaluwarsa';
            case 'critical': return 'Kritis (<=30 hr)';
            case 'warning': return 'Segera Berakhir';
            case 'active': return 'Berlaku';
            case 'missing': return 'Belum Ada Sertifikat';
            default: return 'Tidak Wajib';
        }
    }
}

if (!function_exists('validity_badge_class')) {
    function validity_badge_class($status)
    {
        switch ($status) {
            case 'expired':
            case 'missing':
            case 'non_compliant':
                return 'bg-red-50 text-red-700 border-red-200';
            case 'critical':
            case 'warning':
            case 'attention':
                return 'bg-amber-50 text-amber-800 border-amber-200';
            case 'active':
            case 'compliant':
                return 'bg-emerald-50 text-emerald-700 border-emerald-200';
            default:
                return 'bg-slate-100 text-slate-600 border-slate-200';
        }
    }
}

if (!function_exists('sk_compliance_label')) {
    function sk_compliance_label($status)
    {
        switch ($status) {
            case 'compliant': return 'Memenuhi Syarat';
            case 'attention': return 'Perlu Perhatian';
            default: return 'Tidak Memenuhi';
        }
    }
}

if (!function_exists('format_date_id')) {
    function format_date_id($date_str)
    {
        if (empty($date_str)) return '—';
        $months = array(
            1 => 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
            'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
        );
        $ts = strtotime($date_str);
        if (!$ts) return html_escape($date_str);
        return date('j', $ts) . ' ' . $months[(int) date('n', $ts)] . ' ' . date('Y', $ts);
    }
}

if (!function_exists('days_label_id')) {
    function days_label_id($days)
    {
        if ($days === NULL) return '—';
        if ($days < 0) return 'Lewat ' . abs($days) . ' hari';
        if ($days === 0) return 'Berakhir hari ini';
        return $days . ' hari lagi';
    }
}
