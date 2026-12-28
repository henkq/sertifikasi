<div class="bg-white border border-[#E2E7EE] rounded-xl overflow-hidden">
  <div class="px-5 py-4 border-b border-[#E2E7EE]">
    <form method="get" class="grid grid-cols-1 sm:grid-cols-6 gap-2">
      <input type="text" name="q" value="<?php echo html_escape($filters['q']); ?>" placeholder="Cari nama, NPP, jabatan..." class="sm:col-span-2 text-xs border border-[#CBD5E1] rounded-lg px-3 py-2">
      <select name="unit_group" class="text-xs border border-[#CBD5E1] rounded-lg px-2 py-2 bg-white">
        <option value="">Semua Kelompok</option>
        <?php foreach ($unit_groups as $g): ?>
          <option value="<?php echo html_escape($g); ?>" <?php echo $filters['unit_group'] === $g ? 'selected' : ''; ?>><?php echo html_escape($g); ?></option>
        <?php endforeach; ?>
      </select>
      <select name="unit_id" class="text-xs border border-[#CBD5E1] rounded-lg px-2 py-2 bg-white">
        <option value="">Semua Unit</option>
        <?php foreach ($units as $u): ?>
          <option value="<?php echo html_escape($u['id']); ?>" <?php echo $filters['unit_id'] === $u['id'] ? 'selected' : ''; ?>><?php echo html_escape($u['name']); ?></option>
        <?php endforeach; ?>
      </select>
      <select name="grade" class="text-xs border border-[#CBD5E1] rounded-lg px-2 py-2 bg-white">
        <option value="">Semua Grade</option>
        <?php foreach ($grades as $gr): ?>
          <option value="<?php echo html_escape($gr); ?>" <?php echo $filters['grade'] === $gr ? 'selected' : ''; ?>><?php echo html_escape($gr); ?></option>
        <?php endforeach; ?>
      </select>
      <button type="submit" class="text-xs font-medium bg-[#1E3A5F] text-white rounded-lg px-3 py-2 hover:bg-[#152B47]">Cari</button>
    </form>
  </div>

  <div class="overflow-x-auto">
    <table class="w-full text-xs">
      <thead class="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E7EE]">
        <tr>
          <th class="text-left px-5 py-2.5 font-medium">Nama & NPP</th>
          <th class="text-left px-4 py-2.5 font-medium">Jabatan</th>
          <th class="text-left px-4 py-2.5 font-medium">Unit Kerja</th>
          <th class="text-left px-4 py-2.5 font-medium">Grade / Status</th>
          <th class="text-right px-5 py-2.5 font-medium">Sertifikat</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-[#F1F5F9]">
        <?php foreach ($employees as $e): ?>
        <tr class="hover:bg-[#F8FAFC]">
          <td class="px-5 py-3">
            <a href="<?php echo site_url('karyawan/detail/' . rawurlencode($e['id'])); ?>" class="font-medium text-[#1E3A5F] hover:underline"><?php echo html_escape($e['name']); ?></a>
            <div class="text-[11px] text-[#64748B] font-mono"><?php echo html_escape($e['nip']); ?></div>
          </td>
          <td class="px-4 py-3 text-[#334155]"><?php echo html_escape($e['position']); ?></td>
          <td class="px-4 py-3 text-[#64748B]"><?php echo html_escape($e['unit_name']); ?></td>
          <td class="px-4 py-3 whitespace-nowrap text-[#475569]"><?php echo html_escape($e['grade'] . ' · ' . $e['employment_status']); ?></td>
          <td class="px-5 py-3 text-right tabular-nums"><?php echo (int) $e['cert_count']; ?></td>
        </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </div>

  <div class="px-5 py-3 border-t border-[#E2E7EE] flex items-center justify-between text-xs text-[#64748B]">
    <div>Total <?php echo number_format($total, 0, ',', '.'); ?> karyawan · Halaman <?php echo (int) $page; ?> / <?php echo (int) $total_pages; ?></div>
    <div class="flex items-center gap-2">
      <?php if ($page > 1): ?>
        <a href="?<?php echo http_build_query(array_merge($filters, array('page' => $page - 1))); ?>" class="px-3 py-1 border border-[#CBD5E1] rounded hover:bg-[#F8FAFC]">Sebelumnya</a>
      <?php endif; ?>
      <?php if ($page < $total_pages): ?>
        <a href="?<?php echo http_build_query(array_merge($filters, array('page' => $page + 1))); ?>" class="px-3 py-1 border border-[#CBD5E1] rounded hover:bg-[#F8FAFC]">Berikutnya</a>
      <?php endif; ?>
    </div>
  </div>
</div>
