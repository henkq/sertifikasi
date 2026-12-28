<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?php echo html_escape($page_title ?? 'Sertika'); ?> — Sertika</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-[#F6F8FA] text-[#0F172A] min-h-screen flex">
  <aside class="w-60 shrink-0 bg-white border-r border-[#E2E7EE] hidden md:flex flex-col sticky top-0 h-screen">
    <div class="h-16 px-6 flex items-center border-b border-[#E2E7EE]">
      <a href="<?php echo site_url('dashboard'); ?>" class="text-lg font-bold tracking-tight text-[#1E3A5F]">Sertika</a>
    </div>
    <nav class="flex-1 px-3 py-5 space-y-1">
      <?php
        $navs = array(
          array('dashboard', 'dashboard', 'Ringkasan'),
          array('certifications', 'sertifikasi', 'Sertifikasi'),
          array('sk_organ', 'sk-organ', 'SK Organ Unit'),
          array('employees', 'karyawan', 'Data Karyawan'),
          array('schedule', 'jadwal', 'Jadwal Berakhir'),
        );
        foreach ($navs as $n):
          $is_active = ($active_tab ?? '') === $n[0];
      ?>
        <a href="<?php echo site_url($n[1]); ?>"
           class="block px-3 py-2.5 rounded-lg text-[13px] font-medium <?php echo $is_active ? 'bg-[#EEF3F8] text-[#1E3A5F]' : 'text-[#475569] hover:bg-[#F6F8FA] hover:text-[#0F172A]'; ?>">
          <?php echo html_escape($n[2]); ?>
        </a>
      <?php endforeach; ?>
    </nav>
    <div class="p-4 border-t border-[#E2E7EE] space-y-2">
      <div class="text-xs font-semibold text-[#0F172A] truncate"><?php echo html_escape($current_user['full_name'] ?? 'Pengelola'); ?></div>
      <div class="text-[11px] text-[#64748B] truncate"><?php echo html_escape($current_user['email'] ?? ''); ?></div>
      <a href="<?php echo site_url('logout'); ?>" class="inline-block text-xs text-[#B91C1C] hover:underline pt-1">Keluar</a>
    </div>
  </aside>

  <div class="flex-1 flex flex-col min-w-0">
    <header class="h-16 bg-white border-b border-[#E2E7EE] px-6 flex items-center justify-between sticky top-0 z-20">
      <div>
        <div class="text-[11px] text-[#64748B]"><?php echo html_escape($breadcrumb ?? ''); ?></div>
        <h1 class="text-base font-semibold tracking-tight text-[#0F172A]"><?php echo html_escape($page_title ?? 'Sertika'); ?></h1>
      </div>
    </header>

    <main class="flex-1 max-w-[1280px] w-full mx-auto px-6 py-6">
      <?php if ($this->session->flashdata('success')): ?>
        <div class="mb-4 px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
          <?php echo html_escape($this->session->flashdata('success')); ?>
        </div>
      <?php endif; ?>
      <?php if ($this->session->flashdata('error')): ?>
        <div class="mb-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800">
          <?php echo html_escape($this->session->flashdata('error')); ?>
        </div>
      <?php endif; ?>
