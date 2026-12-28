<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
  <div class="bg-white border border-[#E2E7EE] rounded-xl p-5">
    <div class="text-xs text-[#64748B]">Total Karyawan</div>
    <div class="text-2xl font-bold text-[#0F172A] mt-1 tabular-nums"><?php echo number_format($total_employees, 0, ',', '.'); ?></div>
    <div class="text-[11px] text-[#64748B] mt-1"><?php echo (int) $total_units; ?> unit kerja</div>
  </div>
  <div class="bg-white border border-[#E2E7EE] rounded-xl p-5">
    <div class="text-xs text-[#64748B]">Total Sertifikasi</div>
    <div class="text-2xl font-bold text-[#1E3A5F] mt-1 tabular-nums"><?php echo number_format($cert_stats['total'], 0, ',', '.'); ?></div>
    <div class="text-[11px] text-emerald-700 mt-1"><?php echo (int) $cert_stats['active']; ?> berlaku</div>
  </div>
  <div class="bg-white border border-[#E2E7EE] rounded-xl p-5">
    <div class="text-xs text-[#64748B]">Perlu Tindakan</div>
    <div class="text-2xl font-bold text-[#B91C1C] mt-1 tabular-nums"><?php echo (int) ($cert_stats['expired'] + $cert_stats['critical']); ?></div>
    <div class="text-[11px] text-[#64748B] mt-1"><?php echo (int) $cert_stats['expired']; ?> kedaluwarsa · <?php echo (int) $cert_stats['critical']; ?> kritis</div>
  </div>
  <div class="bg-white border border-[#E2E7EE] rounded-xl p-5">
    <div class="text-xs text-[#64748B]">SK Organ Unit</div>
    <div class="text-2xl font-bold text-[#0F172A] mt-1 tabular-nums"><?php echo (int) $sk_total; ?></div>
    <div class="text-[11px] text-[#64748B] mt-1"><?php echo (int) $sk_compliant; ?> patuh · <?php echo (int) $sk_non_compliant; ?> tidak memenuhi</div>
  </div>
</div>

<?php if (!empty($attention_certs)): ?>
<section class="bg-white border border-[#E2E7EE] rounded-xl mb-6 overflow-hidden">
  <div class="px-5 py-4 border-b border-[#E2E7EE] flex items-center justify-between">
    <h2 class="text-sm font-semibold">Sertifikasi Kedaluwarsa / Segera Berakhir</h2>
    <a href="<?php echo site_url('sertifikasi?status=expiring_90'); ?>" class="text-xs text-[#1E3A5F] hover:underline">Lihat semua</a>
  </div>
  <div class="overflow-x-auto">
    <table class="w-full text-xs">
      <thead class="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E7EE]">
        <tr>
          <th class="text-left px-5 py-2.5 font-medium">Karyawan</th>
          <th class="text-left px-4 py-2.5 font-medium">Skema</th>
          <th class="text-left px-4 py-2.5 font-medium">Unit Kerja</th>
          <th class="text-left px-4 py-2.5 font-medium">Berakhir</th>
          <th class="text-left px-5 py-2.5 font-medium">Status</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-[#F1F5F9]">
        <?php foreach ($attention_certs as $c): $st = validity_status($c['expiry_date']); $days = days_remaining($c['expiry_date']); ?>
        <tr>
          <td class="px-5 py-3">
            <div class="font-medium text-[#0F172A]"><?php echo html_escape($c['employee_name']); ?></div>
            <div class="text-[11px] text-[#64748B] font-mono"><?php echo html_escape($c['nip']); ?></div>
          </td>
          <td class="px-4 py-3 text-[#334155]"><?php echo html_escape($c['scheme_name']); ?></td>
          <td class="px-4 py-3 text-[#64748B]"><?php echo html_escape($c['unit_name']); ?></td>
          <td class="px-4 py-3 whitespace-nowrap">
            <div><?php echo format_date_id($c['expiry_date']); ?></div>
            <div class="text-[11px] text-[#64748B]"><?php echo days_label_id($days); ?></div>
          </td>
          <td class="px-5 py-3">
            <span class="inline-block px-2 py-0.5 rounded border text-[11px] font-medium <?php echo validity_badge_class($st); ?>">
              <?php echo validity_label($st); ?>
            </span>
          </td>
        </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</section>
<?php endif; ?>

<section class="bg-white border border-[#E2E7EE] rounded-xl overflow-hidden">
  <div class="px-5 py-4 border-b border-[#E2E7EE] flex flex-wrap items-center justify-between gap-3">
    <h2 class="text-sm font-semibold">Rekapitulasi per Unit Kerja</h2>
    <form method="get" class="flex items-center gap-2">
      <select name="group" onchange="this.form.submit()" class="text-xs border border-[#CBD5E1] rounded-lg px-2.5 py-1.5 bg-white">
        <option value="">Semua Kelompok Unit</option>
        <?php foreach ($unit_groups as $g): ?>
          <option value="<?php echo html_escape($g); ?>" <?php echo $selected_group === $g ? 'selected' : ''; ?>><?php echo html_escape($g); ?></option>
        <?php endforeach; ?>
      </select>
    </form>
  </div>
  <div class="overflow-x-auto">
    <table class="w-full text-xs">
      <thead class="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E7EE]">
        <tr>
          <th class="text-left px-5 py-2.5 font-medium">Unit Kerja</th>
          <th class="text-left px-4 py-2.5 font-medium">Kelompok</th>
          <th class="text-right px-4 py-2.5 font-medium">Karyawan</th>
          <th class="text-right px-4 py-2.5 font-medium">Sertifikat</th>
          <th class="text-right px-5 py-2.5 font-medium">Kedaluwarsa</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-[#F1F5F9]">
        <?php foreach ($units as $u): $uid = $u['id']; ?>
        <tr class="hover:bg-[#F8FAFC]">
          <td class="px-5 py-2.5 font-medium text-[#0F172A]"><?php echo html_escape($u['name']); ?></td>
          <td class="px-4 py-2.5 text-[#64748B]"><?php echo html_escape($u['unit_group']); ?></td>
          <td class="px-4 py-2.5 text-right tabular-nums"><?php echo number_format((int) $u['employee_count'], 0, ',', '.'); ?></td>
          <td class="px-4 py-2.5 text-right tabular-nums"><?php echo (int) ($cert_count_by_unit[$uid] ?? 0); ?></td>
          <td class="px-5 py-2.5 text-right tabular-nums <?php echo ($expired_by_unit[$uid] ?? 0) > 0 ? 'text-[#B91C1C] font-semibold' : 'text-[#64748B]'; ?>">
            <?php echo (int) ($expired_by_unit[$uid] ?? 0); ?>
          </td>
        </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</section>
