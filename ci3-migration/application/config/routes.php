<?php
defined('BASEPATH') OR exit('No direct script access allowed');

$route['default_controller'] = 'dashboard';
$route['404_override'] = '';
$route['translate_uri_dashes'] = FALSE;

// Auth
$route['login'] = 'auth/login';
$route['setup'] = 'auth/setup';
$route['logout'] = 'auth/logout';

// Dashboard
$route['dashboard'] = 'dashboard/index';

// Sertifikasi
$route['sertifikasi'] = 'certifications/index';
$route['sertifikasi/tambah'] = 'certifications/store';
$route['sertifikasi/perpanjang/(:any)'] = 'certifications/renew/$1';
$route['sertifikasi/lampiran/(:any)'] = 'certifications/upload_attachment/$1';
$route['sertifikasi/hapus/(:any)'] = 'certifications/delete/$1';

// SK Organ Unit
$route['sk-organ'] = 'sk_organ/index';
$route['sk-organ/tambah'] = 'sk_organ/store';
$route['sk-organ/detail/(:any)'] = 'sk_organ/detail/$1';
$route['sk-organ/perpanjang/(:any)'] = 'sk_organ/renew/$1';
$route['sk-organ/lampiran/(:any)'] = 'sk_organ/upload_attachment/$1';
$route['sk-organ/anggota/tambah/(:any)'] = 'sk_organ/add_member/$1';
$route['sk-organ/anggota/hapus/(:any)/(:any)'] = 'sk_organ/remove_member/$1/$2';
$route['sk-organ/api/karyawan-unit/(:any)'] = 'sk_organ/employees_by_unit/$1';

// Karyawan
$route['karyawan'] = 'employees/index';
$route['karyawan/tambah'] = 'employees/store';
$route['karyawan/detail/(:any)'] = 'employees/detail/$1';
$route['karyawan/foto/(:any)'] = 'employees/upload_photo/$1';
$route['karyawan/foto/hapus/(:any)'] = 'employees/remove_photo/$1';

// Jadwal Berakhir
$route['jadwal'] = 'schedule/index';

// Lampiran aman (download & preview via controller)
$route['lampiran/(:num)'] = 'attachments/view/$1';
$route['lampiran/foto/(:any)'] = 'attachments/employee_photo/$1';
