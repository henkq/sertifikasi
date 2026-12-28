<?php $d = $eval['decree']; ?>
<div class="mb-4">
  <a href="<?php echo site_url('sk-organ'); ?>" class="text-xs text-[#1E3A5F] hover:underline">&larr; Kembali ke daftar SK Organ</a>
</div>

<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
  <div class="lg:col-span-2 space-y-6">
    <div class="bg-white border border-[#E2E7EE] rounded-xl p-5">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 class="text-base font-semibold text-[#0F172A]"><?php echo html_escape($d['organ_name']); ?></h2>
          <p class="text-xs text-[#64748B] mt-1"><?php echo html_escape($d['sk_number']); ?> · <?php echo html_escape($d['unit_name']); ?></p>
          <p class="text-xs text-[#64748B] mt-1">Berlaku: <?php echo format_date_id($d['issue_date']); ?> — <?php echo format_date_id($d['expiry_date']); ?> (<?php echo days_label_id($eval['sk_days_remaining']); ?>)</p>
        </div>
        <span class="px-2.5 py-1 rounded border text-xs font-medium <?php echo validity_badge_class($eval['compliance_status']); ?>">
          <?php echo sk_compliance_label($eval['compliance_status']); ?>
        </span>
      </div>
      <?php if (!empty($d['attachment_id'])): ?>
        <div class="mt-3 pt-3 border-t border-[#E2E7EE]">
          <a target="_blank" rel="noopener" href="<?php echo site_url('lampiran/' . (int) $d['attachment_id']); ?>" class="text-xs font-medium text-[#1E3A5F] hover:underline">Lihat Lampiran: <?php echo html_escape($d['attachment_name']); ?></a>
        </div>
      <?php endif; ?>
    </div>

    <div class="bg-white border border-[#E2E7EE] rounded-xl overflow-hidden">
      <div class="px-5 py-4 border-b border-[#E2E7EE]">
        <h3 class="text-sm font-semibold">Susunan Personel SK (Hanya Karyawan <?php echo html_escape($d['unit_name']); ?>)</h3>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-xs">
          <thead class="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E7EE]">
            <tr>
              <th class="text-left px-4 py-2.5 font-medium">Jabatan Struktur</th>
              <th class="text-left px-4 py-2.5 font-medium">Personel</th>
              <th class="text-left px-4 py-2.5 font-medium">Syarat Sertifikat</th>
              <th class="text-left px-4 py-2.5 font-medium">Status</th>
              <th class="text-right px-4 py-2.5 font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#F1F5F9]">
            <?php if (empty($eval['members'])): ?>
              <tr><td colspan="5" class="px-4 py-8 text-center text-[#64748B]">Belum ada personel yang ditunjuk.</td></tr>
            <?php endif; ?>
            <?php foreach ($eval['members'] as $m): ?>
            <tr>
              <td class="px-4 py-3 font-medium text-[#0F172A]"><?php echo html_escape($m['role_title']); ?></td>
              <td class="px-4 py-3">
                <div class="font-medium"><?php echo html_escape($m['employee_name'] ?? '—'); ?></div>
                <div class="text-[11px] text-[#64748B] font-mono"><?php echo html_escape($m['nip'] ?? ''); ?></div>
                <?php if ($m['is_cross_unit']): ?>
                  <div class="text-[11px] text-[#B91C1C] font-medium">Peringatan: Lintas unit kerja</div>
                <?php endif; ?>
              </td>
              <td class="px-4 py-3 text-[#475569]"><?php echo html_escape($m['scheme_name'] ?: 'Tidak diwajibkan'); ?></td>
              <td class="px-4 py-3">
                <span class="inline-block px-2 py-0.5 rounded border text-[11px] font-medium <?php echo validity_badge_class($m['cert_status']); ?>">
                  <?php echo validity_label($m['cert_status']); ?>
                </span>
              </td>
              <td class="px-4 py-3 text-right">
                <?php echo form_open('sk-organ/anggota/hapus/' . $d['id'] . '/' . $m['id'], array('class' => 'inline', 'onsubmit' => "return confirm('Hapus personel ini?');")); ?>
                  <button type="submit" class="text-[11px] text-[#B91C1C] hover:underline">Hapus</button>
                <?php echo form_close(); ?>
              </td>
            </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    </div>
  </div>

  <div class="space-y-6">
    <div class="bg-white border border-[#E2E7EE] rounded-xl p-5">
      <h3 class="text-sm font-semibold mb-3">Tambah Personel (Satu Unit Kerja)</h3>
      <?php echo form_open('sk-organ/anggota/tambah/' . $d['id'], array('class' => 'space-y-3')); ?>
        <div>
          <label class="block text-xs font-medium text-[#334155] mb-1">Jabatan Struktur</label>
          <?php if ($active_template && !empty($active_template['roles'])): ?>
            <select name="role_title" required class="w-full text-xs border border-[#CBD5E1] rounded-lg px-2.5 py-2 bg-white">
              <?php foreach ($active_template['roles'] as $r): ?>
                <option value="<?php echo html_escape($r['role_title']); ?>">
                  <?php echo html_escape($r['role_title'] . ($r['allow_multiple'] ? ' (dapat >1)' : ' (maks 1)')); ?>
                </option>
              <?php endforeach; ?>
            </select>
          <?php else: ?>
            <input type="text" name="role_title" required class="w-full text-xs border border-[#CBD5E1] rounded-lg px-3 py-2">
          <?php endif; ?>
        </div>
        <div>
          <label class="block text-xs font-medium text-[#334155] mb-1">Karyawan Unit Ini (<?php echo count($unit_employees); ?> orang)</label>
          <select name="employee_id" required class="w-full text-xs border border-[#CBD5E1] rounded-lg px-2.5 py-2 bg-white">
            <option value="">Pilih karyawan...</option>
            <?php foreach ($unit_employees as $ue): ?>
              <option value="<?php echo html_escape($ue['id']); ?>"><?php echo html_escape($ue['name'] . ' (' . $ue['nip'] . ') — ' . $ue['position']); ?></option>
            <?php endforeach; ?>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-[#334155] mb-1">Syarat Sertifikasi (opsional)</label>
          <select name="required_scheme_id" class="w-full text-xs border border-[#CBD5E1] rounded-lg px-2.5 py-2 bg-white">
            <option value="">Tidak diwajibkan</option>
            <?php foreach ($schemes as $s): ?>
              <option value="<?php echo html_escape($s['id']); ?>"><?php echo html_escape($s['name']); ?></option>
            <?php endforeach; ?>
          </select>
        </div>
        <button type="submit" class="w-full py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#152B47] rounded-lg">Tambahkan ke SK</button>
      <?php echo form_close(); ?>
    </div>

    <div class="bg-white border border-[#E2E7EE] rounded-xl p-5">
      <h3 class="text-sm font-semibold mb-3">Perbarui / Unggah Lampiran SK</h3>
      <?php echo form_open_multipart('sk-organ/lampiran/' . $d['id'], array('class' => 'space-y-3')); ?>
        <input type="file" name="attachment" required accept=".pdf,.jpg,.jpeg,.png" class="w-full text-xs">
        <button type="submit" class="w-full py-2 text-xs font-medium border border-[#1E3A5F] text-[#1E3A5F] rounded-lg hover:bg-[#EEF3F8]">Unggah Lampiran SK</button>
      <?php echo form_close(); ?>
    </div>
  </div>
</div>
