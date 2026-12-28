<div class="mb-4">
  <a href="<?php echo site_url('karyawan'); ?>" class="text-xs text-[#1E3A5F] hover:underline">&larr; Kembali ke Data Karyawan</a>
</div>

<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
  <div class="bg-white border border-[#E2E7EE] rounded-xl p-5 space-y-4">
    <div class="flex items-center gap-4">
      <?php if (!empty($employee['avatar_path'])): ?>
        <img src="<?php echo site_url('lampiran/foto/' . rawurlencode($employee['id'])); ?>" alt="<?php echo html_escape($employee['name']); ?>" class="w-16 h-16 rounded-full object-cover border border-[#E2E7EE]">
      <?php else: ?>
        <div class="w-16 h-16 rounded-full bg-[#EEF3F8] text-[#1E3A5F] font-bold flex items-center justify-center text-lg">
          <?php echo html_escape(strtoupper(substr($employee['name'], 0, 2))); ?>
        </div>
      <?php endif; ?>
      <div>
        <h2 class="text-sm font-semibold text-[#0F172A]"><?php echo html_escape($employee['name']); ?></h2>
        <div class="text-xs text-[#64748B] font-mono">NPP: <?php echo html_escape($employee['nip']); ?></div>
        <div class="text-xs text-[#475569] mt-0.5"><?php echo html_escape($employee['position']); ?></div>
      </div>
    </div>

    <div class="pt-3 border-t border-[#E2E7EE] space-y-2 text-xs">
      <div><span class="text-[#64748B]">Unit Kerja:</span> <?php echo html_escape($employee['unit_name']); ?></div>
      <div><span class="text-[#64748B]">Grade / Level:</span> <?php echo html_escape($employee['grade'] . ' / ' . ($employee['level'] ?: '—')); ?></div>
      <div><span class="text-[#64748B]">Departemen:</span> <?php echo html_escape($employee['department'] ?: '—'); ?></div>
      <div><span class="text-[#64748B]">Status Kontrak:</span> <?php echo html_escape($employee['employment_status']); ?></div>
      <div><span class="text-[#64748B]">Pendidikan:</span> <?php echo html_escape($employee['education'] ?: '—'); ?></div>
      <div><span class="text-[#64748B]">Tanggal Masuk:</span> <?php echo html_escape($employee['hire_date'] ?: '—'); ?></div>
    </div>

    <div class="pt-3 border-t border-[#E2E7EE]">
      <div class="text-xs font-medium mb-2">Foto Profil (JPG/PNG maks 2MB)</div>
      <?php echo form_open_multipart('karyawan/foto/' . $employee['id'], array('class' => 'space-y-2')); ?>
        <input type="file" name="photo" accept=".jpg,.jpeg,.png" required class="w-full text-xs">
        <button type="submit" class="w-full py-1.5 text-xs font-medium text-white bg-[#1E3A5F] rounded-lg">Unggah Foto</button>
      <?php echo form_close(); ?>
    </div>
  </div>

  <div class="lg:col-span-2 space-y-6">
    <?php if (!empty($concurrent)): ?>
    <div class="bg-white border border-[#E2E7EE] rounded-xl p-5">
      <h3 class="text-sm font-semibold mb-3">Jabatan Rangkap</h3>
      <div class="space-y-2">
        <?php foreach ($concurrent as $cp): ?>
          <div class="text-xs p-3 bg-[#F8FAFC] border border-[#E2E7EE] rounded-lg">
            <div class="font-medium text-[#0F172A]"><?php echo html_escape($cp['position']); ?></div>
            <div class="text-[#64748B] mt-0.5"><?php echo html_escape($cp['unit_name'] . ' · ' . $cp['department'] . ' · ' . $cp['grade']); ?></div>
          </div>
        <?php endforeach; ?>
      </div>
    </div>
    <?php endif; ?>

    <div class="bg-white border border-[#E2E7EE] rounded-xl overflow-hidden">
      <div class="px-5 py-4 border-b border-[#E2E7EE]">
        <h3 class="text-sm font-semibold">Sertifikasi Dimiliki (<?php echo count($certifications); ?>)</h3>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-xs">
          <thead class="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E7EE]">
            <tr>
              <th class="text-left px-4 py-2.5 font-medium">Skema</th>
              <th class="text-left px-4 py-2.5 font-medium">No. Sertifikat</th>
              <th class="text-left px-4 py-2.5 font-medium">Berakhir</th>
              <th class="text-left px-4 py-2.5 font-medium">Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#F1F5F9]">
            <?php if (empty($certifications)): ?>
              <tr><td colspan="4" class="px-4 py-8 text-center text-[#64748B]">Belum ada sertifikasi tercatat.</td></tr>
            <?php endif; ?>
            <?php foreach ($certifications as $c): $st = validity_status($c['expiry_date']); ?>
            <tr>
              <td class="px-4 py-3 font-medium"><?php echo html_escape($c['scheme_name']); ?></td>
              <td class="px-4 py-3 text-[#64748B]"><?php echo html_escape($c['certificate_number']); ?></td>
              <td class="px-4 py-3"><?php echo format_date_id($c['expiry_date']); ?></td>
              <td class="px-4 py-3"><span class="px-2 py-0.5 rounded border text-[11px] font-medium <?php echo validity_badge_class($st); ?>"><?php echo validity_label($st); ?></span></td>
            </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</div>
