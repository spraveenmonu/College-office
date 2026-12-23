<?php
/**
 * Grace Office — Zero-Config JSON Datastore & Auth Helpers (PHP)
 * Works on PHP 8.0+ without MySQL, SQLite, or Composer.
 */
require_once __DIR__ . '/seed.php';
require_once __DIR__ . '/roles.php';

define('GRACE_STORE_PATH', dirname(__DIR__) . '/data/store.json');

function grace_load_store(): array {
    $dir = dirname(GRACE_STORE_PATH);
    if (!is_dir($dir)) {
        mkdir($dir, 0775, true);
    }
    if (!file_exists(GRACE_STORE_PATH)) {
        $data = grace_seed_data();
        foreach ($data['files'] as $f) {
            $data['versions'][] = [
                'id' => $f['id'] * 100 + 1,
                'file_id' => $f['id'],
                'version_number' => 1,
                'content' => $f['content'],
                'saved_by' => $f['owner_name'],
                'note' => $f['module'] === 'notes' ? 'Important checklist note' : 'Initial starter file',
                'created_at' => $f['created_at'],
            ];
        }
        grace_save_store($data);
        return $data;
    }
    $raw = file_get_contents(GRACE_STORE_PATH);
    $decoded = json_decode($raw ?: '', true);
    if (!is_array($decoded) || empty($decoded['users'])) {
        $data = grace_seed_data();
        grace_save_store($data);
        return $data;
    }
    return $decoded;
}

function grace_save_store(array $data): void {
    $dir = dirname(GRACE_STORE_PATH);
    if (!is_dir($dir)) {
        mkdir($dir, 0775, true);
    }
    $tmp = GRACE_STORE_PATH . '.tmp';
    file_put_contents($tmp, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
    rename($tmp, GRACE_STORE_PATH);
}

function grace_next_id(array &$store): int {
    $store['next_id'] = (int)($store['next_id'] ?? 100) + 1;
    return $store['next_id'];
}

function grace_now(): string {
    return date('Y-m-d H:i:s');
}

function grace_log_audit(array &$store, ?array $user, string $action, ?string $toolName, array $params, string $status, int $rowCount = 0): void {
    $entry = [
        'id' => grace_next_id($store),
        'user_id' => $user['id'] ?? null,
        'user_email' => $user['email'] ?? 'unknown',
        'user_role' => $user['role'] ?? 'unknown',
        'action' => $action,
        'tool_name' => $toolName,
        'params_json' => json_encode($params),
        'status' => $status,
        'row_count' => $rowCount,
        'created_at' => grace_now(),
    ];
    array_unshift($store['audit_logs'], $entry);
    $store['audit_logs'] = array_slice($store['audit_logs'], 0, 120);
}

function grace_safe_user(array $u): array {
    unset($u['password_hash']);
    $u['role'] = grace_normalize_role($u['role'] ?? 'staffs');
    $u['roleCaps'] = grace_role_caps($u['role']);
    return $u;
}

function grace_current_user(): ?array {
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }
    if (empty($_SESSION['grace_user_id'])) {
        return null;
    }
    $store = grace_load_store();
    foreach ($store['users'] as $u) {
        if ((int)$u['id'] === (int)$_SESSION['grace_user_id']) {
            return grace_safe_user($u);
        }
    }
    return null;
}

function grace_reset_store(): array {
    $old = grace_load_store();
    $data = grace_seed_data();
    // Preserve any user-changed passwords when resetting workspace files
    if (!empty($old['users'])) {
        $data['users'] = $old['users'];
    }
    foreach ($data['files'] as $f) {
        $data['versions'][] = [
            'id' => $f['id'] * 100 + 1,
            'file_id' => $f['id'],
            'version_number' => 1,
            'content' => $f['content'],
            'saved_by' => $f['owner_name'],
            'note' => 'Reset starter file',
            'created_at' => $f['created_at'],
        ];
    }
    grace_save_store($data);
    return $data;
}
