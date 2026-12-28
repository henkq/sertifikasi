<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Attachments extends MY_Controller
{
    public function view($attachment_id)
    {
        $row = $this->db->where('id', (int) $attachment_id)->get('attachments')->row_array();
        if (!$row) {
            show_404();
            return;
        }

        $base_dir = realpath(FCPATH . 'uploads' . DIRECTORY_SEPARATOR . 'documents');
        $target = $base_dir ? realpath($base_dir . DIRECTORY_SEPARATOR . basename($row['stored_name'])) : FALSE;

        if (!$base_dir || !$target || strpos($target, $base_dir . DIRECTORY_SEPARATOR) !== 0 || !is_file($target)) {
            show_404();
            return;
        }

        header('Content-Type: ' . $row['mime_type']);
        header('X-Content-Type-Options: nosniff');
        header('Content-Disposition: inline; filename="' . str_replace('"', '', basename($row['original_name'])) . '"');
        header('Content-Length: ' . filesize($target));
        readfile($target);
        exit;
    }

    public function employee_photo($employee_id)
    {
        $emp = $this->db->select('avatar_path')->where('id', $employee_id)->get('employees')->row_array();
        if (!$emp || empty($emp['avatar_path'])) {
            show_404();
            return;
        }

        $base_dir = realpath(FCPATH . 'uploads' . DIRECTORY_SEPARATOR . 'photos');
        $target = $base_dir ? realpath($base_dir . DIRECTORY_SEPARATOR . basename($emp['avatar_path'])) : FALSE;

        if (!$base_dir || !$target || strpos($target, $base_dir . DIRECTORY_SEPARATOR) !== 0 || !is_file($target)) {
            show_404();
            return;
        }

        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($target);
        header('Content-Type: ' . ($mime ?: 'image/jpeg'));
        header('X-Content-Type-Options: nosniff');
        header('Content-Length: ' . filesize($target));
        readfile($target);
        exit;
    }
}
