<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
  <div class="lg:col-span-2 bg-white border border-[#E2E7EE] rounded-xl overflow-hidden">
    <div class="px-5 py-4 border-b border-[#E2E7EE]">
      <form method="get" class="grid grid-cols-1 sm:grid-cols-4 gap-2">
        <input type="text" name="q" value="<?php echo html_escape($filters['q']); ?>" placeholder="Cari nama, NIP, skema..." class="text-xs border border-[#CBD5E1] rounded-lg px-3 py-2">
        <select name="unit_id" class="text-xs border border-[#CBD5E1] rounded-lg px-2 py-2 bg-white">
          <option value="">Semua Unit</option>
          <?php foreach ($units as $u): ?>
            <option value="<?php echo html_escape($u['id']); ?>" <?php echo $filters['unit_id'] === $u['id'] ? 'selected' : ''; ?>><?php echo html_escape($u['name']); ?></option>
          <?php endforeach; ?>
        </select>
        <select name="status" class="text-xs border border-[#CBD5E1] rounded-lg px-2 py-2 bg-white">
          <option value="">Semua Status</option>
          <option value="expired" <?php echo $filters['status'] === 'expired' ? 'selected' : ''; ?>>Kedaluwarsa</option>
          <option value="critical" <?php echo $filters['status'] === 'critical' ? 'selected' : ''; ?>>Kritis (&le;30 hr)</option>
          <option value="warning" <?php echo $filters['status'] === 'warning' ? 'selected' : ''; ?>>Segera Berakhir</option>
          <option value="expiring_90" <?php echo $filters['status'] === 'expiring_90' ? 'selected' : ''; ?>>Berakhir &le;90 hr</option>
          <option value="active" <?php echo $filters['status'] === 'active' ? 'selected' : ''; ?>>Berlaku</option>
        </select>
        <button type="submit" class="text-xs font-medium bg-[#1E3A5F] text-white rounded-lg px-3 py-2 hover:bg-[#152B47]">Terapkan Filter</button>
      </form>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-xs">
        <thead class="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E7EE]">
          <tr>
            <th class="text-left px-4 py-2.5 font-medium">Karyawan</th>
            <th class="text-left px-4 py-2.5 font-medium">Skema & Nomor</th>
            <th class="text-left px-4 py-2.5 font-medium">Masa Berlaku</th>
            <th class="text-left px-4 py-2.5 font-medium">Lampiran</th>
            <th class="text-left px-4 py-2.5 font-medium">Status</th>
            <th class="text-right px-4 py-2.5 font-medium">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#F1F5F9]">
          <?php if (empty($certifications)): ?>
            <tr><td colspan="6" class="px-4 py-10 text-center text-[#64748B]">Tidak ada data sertifikasi yang cocok.</td></tr>
          <?php endif; ?>
          <?php foreach ($certifications as $c): $st = validity_status($c['expiry_date']); $days = days_remaining($c['expiry_date']); ?>
          <tr class="hover:bg-[#F8FAFC]">
            <td class="px-4 py-3">
              <a href="<?php echo site_url('karyawan/detail/' . rawurlencode($c['employee_id'])); ?>" class="font-medium text-[#1E3A5F] hover:underline"><?php echo html_escape($c['employee_name']); ?></a>
              <div class="text-[11px] text-[#64748B] font-mono"><?php echo html_escape($c['nip']); ?></div>
            </td>
            <td class="px-4 py-3">
              <div class="font-medium text-[#0F172A]"><?php echo html_escape($c['scheme_name']); ?></div>
              <div class="text-[11px] text-[#64748B]"><?php echo html_escape($c['certificate_number']); ?> · <?php echo html_escape($c['issuer']); ?></div>
            </td>
            <td class="px-4 py-3 whitespace-nowrap">
              <div><?php echo format_date_id($c['expiry_date']); ?></div>
              <div class="text-[11px] text-[#64748B]"><?php echo days_label_id($days); ?></div>
            </td>
            <td class="px-4 py-3">
              <?php if (!empty($c['attachment_id'])): ?>
                <a target="_blank" rel="noopener" href="<?php echo site_url('lampiran/' . (int) $c['attachment_id']); ?>" class="text-[#1E3A5F] hover:underline">Lihat Berkas</a>
              <?php else: ?>
                <span class="text-[#94A3B8]">—</span>
              <?php endif; ?>
            </td>
            <td class="px-4 py-3 whitespace-nowrap">
              <span class="inline-block px-2 py-0.5 rounded border text-[11px] font-medium <?php echo validity_badge_class($st); ?>"><?php echo validity_label($st); ?></span>
            </td>
            <td class="px-4 py-3 text-right whitespace-nowrap">
              <?php echo form_open('sertifikasi/hapus/' . $c['id'], array('class' => 'inline', 'onsubmit' => "return confirm('Hapus sertifikasi ini?');")); ?>
                <button type="submit" class="text-[11px] text-[#B91C1C] hover:underline">Hapus</button>
              <?php echo form_close(); ?>
            </td>
          </tr>
          <?php endforeach; ?>
        </tbody>
      </table>
    </div>
  </div>

  <div class="bg-white border border-[#E2E7EE] rounded-xl p-5 h-fit">
    <h2 class="text-sm font-semibold mb-4">Catat Sertifikasi Baru</h2>
    <?php echo form_open_multipart('sertifikasi/tambah', array('class' => 'space-y-3')); ?>
      <div>
        <label class="block text-xs font-medium text-[#334155] mb-1">Karyawan</label>
        <select name="employee_id" required class="w-full text-xs border border-[#CBD5E1] rounded-lg px-2.5 py-2 bg-white">
          <option value="">Pilih karyawan...</option>
          <?php foreach ($employees as $e): ?>
            <option value="<?php echo html_escape($e['id']); ?>"><?php echo html_escape($e['name'] . ' (' . $e['nip'] . ')'); ?></option>
          <?php endforeach; ?>
        </select>
      </div>
      <div>
        <label class="block text-xs font-medium text-[#334155] mb-1">Skema Sertifikasi</label>
        <select name="scheme_id" required class="w-full text-xs border border-[#CBD5E1] rounded-lg px-2.5 py-2 bg-white">
          <option value="">Pilih skema...</option>
          <?php foreach ($schemes as $s): ?>
            <option value="<?php echo html_escape($s['id']); ?>"><?php echo html_escape($s['name']); ?></option>
          <?php endforeach; ?>
        </select>
      </div>
      <div>
        <label class="block text-xs font-medium text-[#334155] mb-1">No. Sertifikat</label>
        <input type="text" name="certificate_number" required class="w-full text-xs border border-[#CBD5E1] rounded-lg px-3 py-2">
      </div>
      <div>
        <label class="block text-xs font-medium text-[#334155] mb-1">Lembaga Penerbit</label>
        <input type="text" name="issuer" required class="w-full text-xs border border-[#CBD5E1] rounded-lg px-3 py-2">
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-xs font-medium text-[#334155] mb-1">Tgl Terbit</label>
          <input type="date" name="issue_date" required class="w-full text-xs border border-[#CBD5E1] rounded-lg px-2 py-2">
        </div>
        <div>
          <label class="block text-xs font-medium text-[#334155] mb-1">Tgl Berakhir</label>
          <input type="date" name="expiry_date" required class="w-full text-xs border border-[#CBD5E1] rounded-lg px-2 py-2">
        </div>
      </div>
      <div>
        <label class="block text-xs font-medium text-[#334155] mb-1">Lampiran (PDF/JPG/PNG, maks 5MB)</label>
        <input type="file" name="attachment" accept=".pdf,.jpg,.jpeg,.png" class="w-full text-xs">
      </div>
      <button type="submit" class="w-full py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#152B47] rounded-lg">Simpan Sertifikasi</button>
    <?php echo form_close(); ?>
  </div>
</div>
