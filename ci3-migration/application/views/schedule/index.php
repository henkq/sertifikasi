<div class="bg-white border border-[#E2E7EE] rounded-xl overflow-hidden">
  <div class="px-5 py-4 border-b border-[#E2E7EE] flex flex-wrap items-center justify-between gap-3">
    <h2 class="text-sm font-semibold">Jadwal Berakhir Sertifikasi & SK Organ</h2>
    <div class="flex items-center gap-2 text-xs">
      <?php foreach (array('30' => '30 Hari', '90' => '90 Hari', '180' => '180 Hari', 'all' => 'Semua') as $k => $label): ?>
        <a href="?window=<?php echo $k; ?>" class="px-3 py-1 rounded-lg border <?php echo $window === $k ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]' : 'border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]'; ?>">
          <?php echo $label; ?>
        </a>
      <?php endforeach; ?>
    </div>
  </div>
  <div class="overflow-x-auto">
    <table class="w-full text-xs">
      <thead class="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E7EE]">
        <tr>
          <th class="text-left px-5 py-2.5 font-medium">Jenis</th>
          <th class="text-left px-4 py-2.5 font-medium">Item</th>
          <th class="text-left px-4 py-2.5 font-medium">Unit Kerja</th>
          <th class="text-left px-4 py-2.5 font-medium">Jatuh Tempo</th>
          <th class="text-left px-5 py-2.5 font-medium">Status</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-[#F1F5F9]">
        <?php if (empty($items)): ?>
          <tr><td colspan="5" class="px-5 py-10 text-center text-[#64748B]">Tidak ada jadwal berakhir pada rentang waktu ini.</td></tr>
        <?php endif; ?>
        <?php foreach ($items as $it): ?>
        <tr>
          <td class="px-5 py-3 font-medium"><?php echo $it['kind'] === 'sk' ? 'SK Organ' : 'Sertifikasi'; ?></td>
          <td class="px-4 py-3">
            <div class="font-medium text-[#0F172A]"><?php echo html_escape($it['title']); ?></div>
            <div class="text-[11px] text-[#64748B]"><?php echo html_escape($it['subtitle']); ?></div>
          </td>
          <td class="px-4 py-3 text-[#64748B]"><?php echo html_escape($it['unit_name']); ?></td>
          <td class="px-4 py-3 whitespace-nowrap">
            <div><?php echo format_date_id($it['expiry_date']); ?></div>
            <div class="text-[11px] text-[#64748B]"><?php echo days_label_id($it['days']); ?></div>
          </td>
          <td class="px-5 py-3">
            <span class="inline-block px-2 py-0.5 rounded border text-[11px] font-medium <?php echo validity_badge_class($it['status']); ?>">
              <?php echo validity_label($it['status']); ?>
            </span>
          </td>
        </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</div>
