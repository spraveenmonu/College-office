<?php
/**
 * Grace Office — Main PHP Entry Point (Deep Navy & Crisp Blue Edition)
 * Zero React, zero Tailwind, zero Composer. Run via: php -S localhost:8000
 */
declare(strict_types=1);

require_once __DIR__ . '/includes/store.php';
$currentUser = grace_current_user();
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Grace Office — Smart Office Suite</title>
  <link rel="stylesheet" href="assets/css/style.css?v=5" />
</head>
<body>
  <div id="app"></div>
  <script>
    window.GRACE_BOOT = {
      user: <?= json_encode($currentUser, JSON_UNESCAPED_UNICODE) ?>
    };
  </script>
  <script src="assets/js/app.js?v=5"></script>
</body>
</html>
