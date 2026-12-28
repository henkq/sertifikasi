<div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
  <div class="lg:col-span-2 space-y-4">
    <div class="bg-white border border-[#E2E7EE] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
      <h2 class="text-sm font-semibold">Daftar SK Organ Unit</h2>
      <form method="get">
        <select name="organ_type" onchange="this.form.submit()" class="text-xs border border-[#CBD5E1] rounded-lg px-2.5 py-1.5 bg-white">
          <option value="">Semua Jenis Organ</option>
          <?php foreach ($templates as $t): ?>
            <option value="<?php echo html_escape($t['name']); ?>" <?php echo $selected_organ === $t['name'] ? 'selected' : ''; ?>><?php echo html_escape($t['name']); ?></option>
          <?php endforeach; ?>
        </select>
      </form>
    </div>

    <?php if (empty($evaluations)): ?>
      <div class="bg-white border border-[#E2E7EE] rounded-xl p-10 text-center text-xs text-[#64748B]">
        Belum ada SK Organ Unit yang diterbitkan. Gunakan formulir di samping untuk menerbitkan SK baru.
      </div>
    <?php else: ?>
      <?php foreach ($evaluations as $ev): $d = $ev['decree']; ?>
      <div class="bg-white border border-[#E2E7EE] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2">
            <a href="<?php echo site_url('sk-organ/detail/' . rawurlencode($d['id'])); ?>" class="text-sm font-semibold text-[#1E3A5F] hover:underline">
              <?php echo html_escape($d['organ_name']); ?>
            </a>
            <span class="px-2 py-0.5 rounded border text-[11px] font-medium <?php echo validity_badge_class($ev['compliance_status']); ?>">
              <?php echo sk_compliance_label($ev['compliance_status']); ?>
            </span>
          </div>
          <div class="text-xs text-[#64748B] mt-1">
            <?php echo html_escape($d['sk_number']); ?> · <?php echo html_escape($d['unit_name']); ?> · Berakhir <?php echo format_date_id($d['expiry_date']); ?>
          </div>
          <div class="text-[11px] text-[#64748B] mt-1">
            <?php echo count($ev['members']); ?> personel · Syarat terpenuhi <?php echo (int) $ev['fulfilled_roles_count']; ?>/<?php echo (int) $ev['required_roles_count']; ?>
          </div>
        </div>
        <a href="<?php echo site_url('sk-organ/detail/' . rawurlencode($d['id'])); ?>" class="px-3 py-1.5 text-xs font-medium border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC]">Kelola Susunan</a>
      </div>
      <?php endforeach; ?>
    <?php endif; ?>
  </div>

  <div class="bg-white border border-[#E2E7EE] rounded-xl p-5 h-fit">
    <h2 class="text-sm font-semibold mb-4">Terbitkan SK Organ Baru</h2>
    <?php echo form_open_multipart('sk-organ/tambah', array('class' => 'space-y-3', 'id' => 'skCreateForm')); ?>
      <div>
        <label class="block text-xs font-medium text-[#334155] mb-1">Jenis Organ SK</label>
        <select name="organ_type" required class="w-full text-xs border border-[#CBD5E1] rounded-lg px-2.5 py-2 bg-white">
          <option value="">Pilih jenis SK...</option>
          <?php foreach ($templates as $t): ?>
            <option value="<?php echo html_escape($t['name']); ?>"><?php echo html_escape($t['name']); ?></option>
          <?php endforeach; ?>
        </select>
      </div>
      <div>
        <label class="block text-xs font-medium text-[#334155] mb-1">Unit Kerja (wajib satu unit)</label>
        <select name="unit_id" required class="w-full text-xs border border-[#CBD5E1] rounded-lg px-2.5 py-2 bg-white">
          <option value="">Pilih unit kerja...</option>
          <?php foreach ($units as $u): ?>
            <option value="<?php echo html_escape($u['id']); ?>"><?php echo html_escape($u['name']); ?></option>
          <?php endforeach; ?>
        </select>
      </div>
      <div>
        <label class="block text-xs font-medium text-[#334155] mb-1">Nomor SK</label>
        <input type="text" name="sk_number" required class="w-full text-xs border border-[#CBD5E1] rounded-lg px-3 py-2">
      </div>
      <div>
        <label class="block text-xs font-medium text-[#334155] mb-1">Diterbitkan Oleh</label>
        <input type="text" name="issued_by" required class="w-full text-xs border border-[#CBD5E1] rounded-lg px-3 py-2">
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
        <label class="block text-xs font-medium text-[#334155] mb-1">Lampiran Berkas SK (PDF/JPG/PNG)</label>
        <input type="file" name="attachment" accept=".pdf,.jpg,.jpeg,.png" class="w-full text-xs">
      </div>
      <button type="submit" class="w-full py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#152B47] rounded-lg">Terbitkan & Lanjut Susun Anggota</button>
    <?php echo form_close(); ?>
  </div>
</div>

<section class="bg-white border border-[#E2E7EE] rounded-xl overflow-hidden">
  <div class="px-5 py-4 border-b border-[#E2E7EE]">
    <h2 class="text-sm font-semibold">Referensi Master Organ (<?php echo count($templates); ?> jenis SK)</h2>
  </div>
  <div class="overflow-x-auto">
    <table class="w-full text-xs">
      <thead class="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E7EE]">
        <tr>
          <th class="text-left px-5 py-2.5 font-medium">Jenis SK Organ</th>
          <th class="text-left px-4 py-2.5 font-medium">Jabatan Struktur</th>
          <th class="text-left px-5 py-2.5 font-medium">Ketentuan</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-[#F1F5F9]">
        <?php foreach ($templates as $t): foreach ($t['roles'] as $r): ?>
        <tr>
          <td class="px-5 py-2.5 font-medium text-[#0F172A]"><?php echo html_escape($t['name']); ?></td>
          <td class="px-4 py-2.5 text-[#334155]"><?php echo html_escape($r['role_title']); ?></td>
          <td class="px-5 py-2.5 text-[#64748B]">
            <?php echo html_escape($r['note'] ?: ($r['allow_multiple'] ? 'Dapat lebih dari 1 personel' : 'Maksimal 1 personel')); ?>
          </td>
        </tr>
        <?php endforeach; endforeach; ?>
      </tbody>
    </table>
  </div>
</section>
