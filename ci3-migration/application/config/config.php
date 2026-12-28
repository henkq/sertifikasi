<?php
defined('BASEPATH') OR exit('No direct script access allowed');

$config['base_url'] = getenv('APP_BASE_URL') ?: 'http://localhost/sertika/';
$config['index_page'] = '';
$config['uri_protocol'] = 'REQUEST_URI';
$config['url_suffix'] = '';
$config['language'] = 'english';
$config['charset'] = 'UTF-8';
$config['enable_hooks'] = FALSE;
$config['subclass_prefix'] = 'MY_';
$config['composer_autoload'] = FALSE;
$config['permitted_uri_chars'] = 'a-z 0-9~%.:_\-';
$config['enable_query_strings'] = FALSE;

$config['log_threshold'] = 1;
$config['log_path'] = '';
$config['log_file_extension'] = '';
$config['log_file_permissions'] = 0644;
$config['log_date_format'] = 'Y-m-d H:i:s';

$config['error_views_path'] = '';
$config['cache_path'] = '';
$config['cache_query_string'] = FALSE;

// Wajib diset melalui env CI3_ENCRYPTION_KEY pada server produksi (minimal 32 karakter acak)
$config['encryption_key'] = getenv('CI3_ENCRYPTION_KEY') ?: bin2hex(random_bytes(16));

// Konfigurasi Session Aman
$config['sess_driver'] = 'files';
$config['sess_cookie_name'] = 'sertika_session';
$config['sess_samesite'] = 'Lax';
$config['sess_expiration'] = 7200;
$config['sess_save_path'] = sys_get_temp_dir();
$config['sess_match_ip'] = FALSE;
$config['sess_time_to_update'] = 300;
$config['sess_regenerate_destroy'] = TRUE;

// Konfigurasi Cookie Aman
$config['cookie_prefix'] = '';
$config['cookie_domain'] = '';
$config['cookie_path'] = '/';
$config['cookie_secure'] = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
$config['cookie_httponly'] = TRUE;
$config['cookie_samesite'] = 'Lax';

// Proteksi XSS dilakukan saat output via html_escape()
$config['global_xss_filtering'] = FALSE;

// CSRF Protection aktif untuk seluruh form POST
$config['csrf_protection'] = TRUE;
$config['csrf_token_name'] = 'sertika_csrf_token';
$config['csrf_cookie_name'] = 'sertika_csrf_cookie';
$config['csrf_expire'] = 7200;
$config['csrf_regenerate'] = TRUE;
$config['csrf_exclude_uris'] = array();

$config['compress_output'] = FALSE;
$config['time_reference'] = 'local';
$config['rewrite_short_tags'] = FALSE;
$config['proxy_ips'] = '';
