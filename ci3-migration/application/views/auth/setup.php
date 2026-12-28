<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Setup Admin — Sertika</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-[#F6F8FA] min-h-screen flex items-center justify-center p-4">
  <div class="w-full max-w-md bg-white border border-[#E2E7EE] rounded-xl p-7 shadow-sm">
    <h1 class="text-xl font-bold text-[#1E3A5F]">Sertika</h1>
    <p class="text-xs text-[#64748B] mt-1">Buat akun pengelola (admin) pertama untuk mulai menggunakan aplikasi.</p>

    <?php if (!empty($error)): ?>
      <div class="mt-4 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"><?php echo html_escape($error); ?></div>
    <?php endif; ?>

    <?php echo form_open('setup', array('class' => 'mt-5 space-y-4')); ?>
      <div>
        <label class="block text-xs font-medium text-[#334155] mb-1">Nama Lengkap</label>
        <input type="text" name="full_name" required class="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg">
      </div>
      <div>
        <label class="block text-xs font-medium text-[#334155] mb-1">Email</label>
        <input type="email" name="email" required class="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg">
      </div>
      <div>
        <label class="block text-xs font-medium text-[#334155] mb-1">Kata Sandi (min. 8 karakter)</label>
        <input type="password" name="password" required minlength="8" class="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg">
      </div>
      <div>
        <label class="block text-xs font-medium text-[#334155] mb-1">Konfirmasi Kata Sandi</label>
        <input type="password" name="password_confirm" required minlength="8" class="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg">
      </div>
      <button type="submit" class="w-full py-2.5 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#152B47] rounded-lg">Buat Akun Admin</button>
    <?php echo form_close(); ?>
  </div>
</body>
</html>
