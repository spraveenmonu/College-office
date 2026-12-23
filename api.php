<?php
/**
 * Grace Office — Unified PHP JSON API Endpoint
 * Handles authentication, password changes, file CRUD, version history,
 * RBAC-filtered dashboard metrics, important notes bundle, and safe AI tool calling.
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=UTF-8');

require_once __DIR__ . '/includes/store.php';
require_once __DIR__ . '/includes/tools.php';

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

function grace_json(array $payload, int $status = 200): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function grace_body(): array {
    $raw = file_get_contents('php://input');
    if (!$raw) return [];
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function grace_can_view_file(array $file, array $user): bool {
    return grace_can_view_file_rbac($file, $user);
}

$action = (string)($_GET['action'] ?? '');
$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$body = grace_body();
$store = grace_load_store();

// Health check
if ($action === 'health') {
    grace_json(['ok' => true, 'service' => 'Grace Office PHP API']);
}

// LOGIN
if ($action === 'login' && $method === 'POST') {
    $email = strtolower(trim((string)($body['email'] ?? '')));
    $password = (string)($body['password'] ?? '');
    if ($email === '' || $password === '') {
        grace_json(['error' => 'Email and password are required.'], 400);
    }
    foreach ($store['users'] as $u) {
        if (strtolower($u['email']) === $email && password_verify($password, $u['password_hash'])) {
            $_SESSION['grace_user_id'] = (int)$u['id'];
            $safe = grace_safe_user($u);
            grace_log_audit($store, $safe, 'login', null, [], 'allowed', 1);
            grace_save_store($store);
            grace_json(['user' => $safe]);
        }
    }
    grace_json(['error' => 'Invalid email or password.'], 401);
}

// LOGOUT
if ($action === 'logout') {
    $_SESSION = [];
    if (session_status() === PHP_SESSION_ACTIVE) {
        session_destroy();
    }
    grace_json(['ok' => true]);
}

// Require authenticated user for all routes below
$user = grace_current_user();
if (!$user) {
    grace_json(['error' => 'Authentication required. Please sign in.'], 401);
}

// CURRENT USER
if ($action === 'me') {
    grace_json(['user' => $user]);
}

// CHANGE PASSWORD (Settings)
if ($action === 'change_password' && $method === 'POST') {
    $current = (string)($body['current_password'] ?? '');
    $newPass = (string)($body['new_password'] ?? '');
    $confirm = (string)($body['confirm_password'] ?? '');

    if ($current === '' || $newPass === '' || $confirm === '') {
        grace_json(['error' => 'All password fields are required.'], 400);
    }
    if (strlen($newPass) < 4) {
        grace_json(['error' => 'New password must be at least 4 characters long.'], 400);
    }
    if ($newPass !== $confirm) {
        grace_json(['error' => 'New password and confirmation do not match.'], 400);
    }

    $foundIdx = null;
    foreach ($store['users'] as $idx => $u) {
        if ((int)$u['id'] === (int)$user['id']) {
            $foundIdx = $idx;
            break;
        }
    }
    if ($foundIdx === null) {
        grace_json(['error' => 'Account not found.'], 404);
    }
    if (!password_verify($current, $store['users'][$foundIdx]['password_hash'])) {
        grace_json(['error' => 'Current password is incorrect.'], 401);
    }

    $store['users'][$foundIdx]['password_hash'] = password_hash($newPass, PASSWORD_DEFAULT);
    grace_log_audit($store, $user, 'change_password', null, [], 'allowed', 1);
    grace_save_store($store);
    grace_json([
        'ok' => true,
        'message' => 'Password updated successfully for ' . $user['email'] . '.',
        'email' => $user['email'],
    ]);
}

// DASHBOARD DATA (RBAC-filtered real chart series)
if ($action === 'dashboard') {
    $role = grace_normalize_role($user['role'] ?? 'staffs');
    $caps = grace_role_caps($role);
    $canFinance = !empty($caps['canViewFinance']);
    $canBudgets = !empty($caps['canViewBudgets']);
    $visibleFiles = array_values(array_filter($store['files'], fn($f) => grace_can_view_file($f, $user) && grace_can_use_module($role, $f['module'])));

    $counts = ['docs' => 0, 'sheets' => 0, 'slides' => 0, 'notes' => 0];
    foreach ($visibleFiles as $f) {
        if (isset($counts[$f['module']])) $counts[$f['module']]++;
    }

    $deptColors = ['#6d28d9', '#7c3aed', '#2563eb', '#059669', '#d97706', '#db2777'];
    $deptPie = [];
    $totalHeadcount = 0;
    foreach ($store['departments'] as $i => $d) {
        $totalHeadcount += (int)$d['headcount'];
        $deptPie[] = [
            'id' => $d['code'],
            'label' => $d['name'],
            'value' => (int)$d['headcount'],
            'color' => $deptColors[$i % count($deptColors)],
            'meta' => 'Lead: ' . $d['lead_name'],
        ];
    }

    $monthLabels = ['2026-09' => 'Sep', '2026-10' => 'Oct', '2026-11' => 'Nov', '2026-12' => 'Dec'];
    $salesMap = [];
    foreach ($store['sales'] as $s) {
        $m = $s['month'];
        if (!isset($salesMap[$m])) $salesMap[$m] = ['revenue' => 0, 'units' => 0, 'deals' => 0];
        $salesMap[$m]['revenue'] += (float)$s['revenue'];
        $salesMap[$m]['units'] += (int)$s['units'];
        $salesMap[$m]['deals']++;
    }
    ksort($salesMap);
    $salesBars = [];
    foreach ($salesMap as $m => $info) {
        $salesBars[] = [
            'label' => $monthLabels[$m] ?? $m,
            'value' => $info['revenue'],
            'sub' => "{$info['deals']} deals - {$info['units']} units",
        ];
    }
    $novRev = $salesMap['2026-11']['revenue'] ?? 0;
    $octRev = $salesMap['2026-10']['revenue'] ?? 0;
    $growth = $octRev > 0 ? (int)round((($novRev - $octRev) / $octRev) * 100) : 0;

    $q4Map = [];
    foreach ($store['budgets'] as $b) {
        if ($b['quarter'] !== 'Q4') continue;
        if ($role === 'hod' && strtolower($b['department']) !== strtolower((string)$user['department'])) continue;
        $dn = $b['department'];
        if (!isset($q4Map[$dn])) $q4Map[$dn] = ['label' => $dn, 'primary' => 0, 'secondary' => 0];
        $q4Map[$dn]['primary'] += (float)$b['allocated'];
        $q4Map[$dn]['secondary'] += (float)$b['spent'];
    }
    $budgetBars = array_values($q4Map);
    $totalAlloc = array_sum(array_column($budgetBars, 'primary'));
    $totalSpent = array_sum(array_column($budgetBars, 'secondary'));
    $budgetPct = $totalAlloc > 0 ? (int)round(($totalSpent / $totalAlloc) * 100) : 0;

    $invBars = [];
    $lowStock = 0;
    foreach ($store['inventory'] as $item) {
        if ($item['quantity'] <= $item['reorder_level']) $lowStock++;
        if (count($invBars) < 7) {
            $invBars[] = [
                'label' => $item['sku'],
                'value' => (int)$item['quantity'],
                'sub' => $item['item_name'] . ' (Reorder: ' . $item['reorder_level'] . ')',
            ];
        }
    }

    $visibleAnnouncements = array_values(array_filter($store['announcements'] ?? [], fn($a) => grace_can_see_announcement($a, $role)));
    $filesPie = [];
    if (grace_can_use_module($role, 'docs')) $filesPie[] = ['id' => 'docs', 'label' => 'Word', 'value' => $counts['docs'], 'color' => '#06358c'];
    if (grace_can_use_module($role, 'sheets')) $filesPie[] = ['id' => 'sheets', 'label' => 'Excel', 'value' => $counts['sheets'], 'color' => '#0b5ed7'];
    if (grace_can_use_module($role, 'slides')) $filesPie[] = ['id' => 'slides', 'label' => 'PowerPoint', 'value' => $counts['slides'], 'color' => '#1c85ff'];
    if (grace_can_use_module($role, 'notes')) $filesPie[] = ['id' => 'notes', 'label' => 'Notes', 'value' => $counts['notes'], 'color' => '#38bdf8'];

    $pinnedNotes = 0;
    foreach ($visibleFiles as $vf) {
        if ($vf['module'] === 'notes' && !empty($vf['content']['pinned'])) $pinnedNotes++;
    }

    grace_json([
        'role' => $role,
        'roleCaps' => $caps,
        'canViewFinance' => $canFinance,
        'canViewBudgets' => $canBudgets,
        'totalFiles' => count($visibleFiles),
        'totalHeadcount' => $totalHeadcount,
        'contactsCount' => count($store['contacts'] ?? []),
        'noticesCount' => count($visibleAnnouncements),
        'pinnedNotesCount' => $pinnedNotes,
        'lowStockCount' => $lowStock,
        'novRevenue' => $novRev,
        'revenueGrowth' => $growth,
        'totalAllocated' => $totalAlloc,
        'totalSpent' => $totalSpent,
        'budgetPct' => $budgetPct,
        'filesPie' => $filesPie,
        'departmentPie' => $deptPie,
        'salesBars' => $canFinance ? $salesBars : null,
        'budgetGroupedBars' => $canBudgets ? $budgetBars : null,
        'inventoryBars' => $invBars,
        'notices' => array_slice($visibleAnnouncements, 0, 5),
        'roleMatrix' => grace_role_definitions(),
    ]);
}

// IMPORTANT NOTES & NOTICES BUNDLE
if ($action === 'notes_bundle') {
    $role = grace_normalize_role($user['role'] ?? 'staffs');
    $notes = array_values(array_filter($store['files'], fn($f) => $f['module'] === 'notes' && grace_can_view_file($f, $user)));
    usort($notes, function ($a, $b) {
        $pa = !empty($a['content']['pinned']) ? 1 : 0;
        $pb = !empty($b['content']['pinned']) ? 1 : 0;
        if ($pa !== $pb) return $pb <=> $pa;
        return strcmp((string)$b['updated_at'], (string)$a['updated_at']);
    });
    $notices = array_values(array_filter($store['announcements'] ?? [], fn($a) => grace_can_see_announcement($a, $role)));
    grace_json([
        'syncedAt' => date('c'),
        'contacts' => $store['contacts'] ?? [],
        'notices' => $notices,
        'notes' => $notes,
    ]);
}

// FILES LIST
if ($action === 'files_list') {
    $role = grace_normalize_role($user['role'] ?? 'staffs');
    $mod = isset($_GET['module']) && $_GET['module'] !== '' ? (string)$_GET['module'] : null;
    if ($mod && !grace_can_use_module($role, $mod)) {
        grace_json(['error' => 'Your designation (' . grace_role_caps($role)['label'] . ') does not have access to this module.'], 403);
    }
    $q = strtolower(trim((string)($_GET['q'] ?? '')));
    $out = [];
    foreach ($store['files'] as $f) {
        if (!grace_can_use_module($role, $f['module'])) continue;
        if ($mod && $f['module'] !== $mod) continue;
        if (!grace_can_view_file($f, $user)) continue;
        if ($q !== '' && !str_contains(strtolower($f['title']), $q) && !str_contains(strtolower($f['template_type']), $q)) continue;
        $f['canEdit'] = true;
        $f['canDelete'] = grace_can_delete_file_rbac($f, $user);
        $out[] = $f;
    }
    usort($out, function ($a, $b) {
        $oa = isset($a['sort_order']) ? (int)$a['sort_order'] : PHP_INT_MAX;
        $ob = isset($b['sort_order']) ? (int)$b['sort_order'] : PHP_INT_MAX;
        if ($oa !== $ob) return $oa <=> $ob;
        $pa = !empty($a['is_pinned']) ? 1 : 0;
        $pb = !empty($b['is_pinned']) ? 1 : 0;
        if ($pa !== $pb) return $pb <=> $pa;
        return strcmp((string)$b['updated_at'], (string)$a['updated_at']);
    });
    grace_json(['files' => $out]);
}

// REORDER FILES (persist drag-and-drop order)
if ($action === 'files_reorder' && $method === 'POST') {
    $mod = (string)($body['module'] ?? '');
    $ids = is_array($body['ordered_ids'] ?? null) ? array_values(array_map('intval', $body['ordered_ids'])) : [];
    if (!$ids) grace_json(['error' => 'No file order provided.'], 400);
    $orderMap = [];
    foreach ($ids as $pos => $fid) {
        $orderMap[$fid] = $pos;
    }
    foreach ($store['files'] as $idx => $f) {
        if ($mod !== '' && $f['module'] !== $mod) continue;
        $fid = (int)$f['id'];
        if (array_key_exists($fid, $orderMap)) {
            $store['files'][$idx]['sort_order'] = $orderMap[$fid];
        }
    }
    grace_save_store($store);
    grace_json(['ok' => true]);
}

// GET SINGLE FILE
if ($action === 'file_get') {
    $id = (int)($_GET['id'] ?? 0);
    foreach ($store['files'] as $f) {
        if ((int)$f['id'] === $id) {
            if (!grace_can_use_module($user['role'], $f['module'])) {
                grace_json(['error' => 'Your designation does not have access to this module.'], 403);
            }
            if (!grace_can_view_file($f, $user)) grace_json(['error' => 'Forbidden.'], 403);
            $f['canEdit'] = true;
            $f['canDelete'] = grace_can_delete_file_rbac($f, $user);
            grace_json(['file' => $f]);
        }
    }
    grace_json(['error' => 'File not found.'], 404);
}

// CREATE FILE
if ($action === 'file_create' && $method === 'POST') {
    $mod = (string)($body['module'] ?? '');
    if (!in_array($mod, ['docs', 'sheets', 'slides', 'notes'], true)) {
        grace_json(['error' => 'Invalid module type.'], 400);
    }
    if (!grace_can_use_module($user['role'], $mod)) {
        grace_json(['error' => 'Your designation (' . grace_role_caps($user['role'])['label'] . ') cannot create files in this module.'], 403);
    }
    $id = grace_next_id($store);
    $now = grace_now();
    $vis = strtolower((string)($body['visibility'] ?? ($mod === 'notes' ? 'private' : 'org')));
    if (!in_array($vis, ['org', 'department', 'private'], true)) $vis = 'org';
    $newFile = [
        'id' => $id,
        'title' => substr(trim((string)($body['title'] ?? 'Untitled')), 0, 140) ?: 'Untitled',
        'module' => $mod,
        'template_type' => (string)($body['template_type'] ?? 'blank'),
        'content' => $body['content'] ?? [],
        'owner_id' => $user['id'],
        'owner_name' => $user['name'],
        'visibility' => $vis,
        'department' => $user['department'],
        'is_pinned' => false,
        'sort_order' => -1,
        'created_at' => $now,
        'updated_at' => $now,
    ];
    array_unshift($store['files'], $newFile);
    array_unshift($store['versions'], [
        'id' => grace_next_id($store),
        'file_id' => $id,
        'version_number' => 1,
        'content' => $newFile['content'],
        'saved_by' => $user['name'],
        'note' => 'Created file',
        'created_at' => $now,
    ]);
    grace_save_store($store);
    $newFile['canEdit'] = true;
    $newFile['canDelete'] = true;
    grace_json(['file' => $newFile], 201);
}

// UPDATE FILE (+ version snapshot, supports visibility toggle)
if ($action === 'file_update' && $method === 'POST') {
    $id = (int)($body['id'] ?? 0);
    foreach ($store['files'] as $idx => $f) {
        if ((int)$f['id'] === $id) {
            if (!grace_can_view_file($f, $user)) {
                grace_json(['error' => 'Forbidden.'], 403);
            }
            $now = grace_now();
            if (array_key_exists('visibility', $body)) {
                $v = strtolower((string)$body['visibility']);
                if (in_array($v, ['org', 'department', 'private'], true) && ((int)$f['owner_id'] === (int)$user['id'] || !empty(grace_role_caps($user['role'])['canDeleteAnyFile']))) {
                    $store['files'][$idx]['visibility'] = $v;
                }
            }
            if (array_key_exists('title', $body)) {
                $t = substr(trim((string)$body['title']), 0, 140);
                if ($t !== '') $store['files'][$idx]['title'] = $t;
            }
            if (array_key_exists('content', $body)) {
                $store['files'][$idx]['content'] = $body['content'];
                $silent = !empty($body['silent']);
                $shouldSnapshot = !$silent;
                if ($silent) {
                    $latestTs = 0;
                    foreach ($store['versions'] as $v) {
                        if ((int)$v['file_id'] === $id) {
                            $ts = strtotime((string)($v['created_at'] ?? '')) ?: 0;
                            if ($ts > $latestTs) $latestTs = $ts;
                        }
                    }
                    if ($latestTs === 0 || (time() - $latestTs) >= 60) {
                        $shouldSnapshot = true;
                    }
                }
                if ($shouldSnapshot) {
                    $maxV = 0;
                    foreach ($store['versions'] as $v) {
                        if ((int)$v['file_id'] === $id && (int)$v['version_number'] > $maxV) {
                            $maxV = (int)$v['version_number'];
                        }
                    }
                    array_unshift($store['versions'], [
                        'id' => grace_next_id($store),
                        'file_id' => $id,
                        'version_number' => $maxV + 1,
                        'content' => $body['content'],
                        'saved_by' => $user['name'],
                        'note' => (string)($body['note'] ?? ($silent ? 'Auto-saved' : 'Saved changes')),
                        'created_at' => $now,
                    ]);
                }
            }
            $store['files'][$idx]['updated_at'] = $now;
            grace_save_store($store);
            $updated = $store['files'][$idx];
            $updated['canEdit'] = true;
            grace_json(['file' => $updated]);
        }
    }
    grace_json(['error' => 'File not found.'], 404);
}

// DELETE FILE (restricted by designation!)
if ($action === 'file_delete' && $method === 'POST') {
    $id = (int)($body['id'] ?? 0);
    $target = null;
    foreach ($store['files'] as $f) {
        if ((int)$f['id'] === $id) { $target = $f; break; }
    }
    if (!$target) grace_json(['error' => 'File not found.'], 404);
    if (!grace_can_delete_file_rbac($target, $user)) {
        grace_log_audit($store, $user, 'file_delete', null, ['file_id' => $id], 'denied', 0);
        grace_save_store($store);
        grace_json(['error' => 'Access denied: your designation cannot delete another user\'s file.'], 403);
    }
    $store['files'] = array_values(array_filter($store['files'], fn($f) => (int)$f['id'] !== $id));
    $store['versions'] = array_values(array_filter($store['versions'], fn($v) => (int)$v['file_id'] !== $id));
    grace_save_store($store);
    grace_json(['ok' => true]);
}

// DELETE ALL FILES IN A MODULE (respects designation RBAC!)
if ($action === 'files_delete_all' && $method === 'POST') {
    $mod = (string)($body['module'] ?? '');
    if ($mod !== '' && !in_array($mod, ['docs', 'sheets', 'slides', 'notes'], true)) {
        grace_json(['error' => 'Invalid module.'], 400);
    }
    $deletedIds = [];
    $kept = [];
    foreach ($store['files'] as $f) {
        $matchesMod = ($mod === '' || $f['module'] === $mod);
        if ($matchesMod && grace_can_view_file($f, $user) && grace_can_delete_file_rbac($f, $user)) {
            $deletedIds[] = (int)$f['id'];
        } else {
            $kept[] = $f;
        }
    }
    if ($deletedIds) {
        $store['files'] = $kept;
        $delMap = array_flip($deletedIds);
        $store['versions'] = array_values(array_filter($store['versions'], fn($v) => !isset($delMap[(int)$v['file_id']])));
        grace_log_audit($store, $user, 'files_delete_all', null, ['module' => $mod, 'count' => count($deletedIds)], 'allowed', count($deletedIds));
        grace_save_store($store);
    }
    grace_json(['ok' => true, 'deletedCount' => count($deletedIds)]);
}

// VERSION HISTORY LIST
if ($action === 'file_versions') {
    $id = (int)($_GET['id'] ?? 0);
    $vers = [];
    foreach ($store['versions'] as $v) {
        if ((int)$v['file_id'] === $id) {
            unset($v['content']);
            $vers[] = $v;
        }
    }
    usort($vers, fn($a, $b) => (int)$b['version_number'] <=> (int)$a['version_number']);
    grace_json(['versions' => array_slice($vers, 0, 20)]);
}

// RESTORE VERSION
if ($action === 'version_restore' && $method === 'POST') {
    $fileId = (int)($body['file_id'] ?? 0);
    $verId = (int)($body['version_id'] ?? 0);
    $targetVer = null;
    foreach ($store['versions'] as $v) {
        if ((int)$v['id'] === $verId && (int)$v['file_id'] === $fileId) {
            $targetVer = $v;
            break;
        }
    }
    if (!$targetVer) grace_json(['error' => 'Version not found.'], 404);
    foreach ($store['files'] as $idx => $f) {
        if ((int)$f['id'] === $fileId) {
            $now = grace_now();
            $store['files'][$idx]['content'] = $targetVer['content'];
            $store['files'][$idx]['updated_at'] = $now;
            $maxV = 0;
            foreach ($store['versions'] as $vv) {
                if ((int)$vv['file_id'] === $fileId && (int)$vv['version_number'] > $maxV) $maxV = (int)$vv['version_number'];
            }
            array_unshift($store['versions'], [
                'id' => grace_next_id($store),
                'file_id' => $fileId,
                'version_number' => $maxV + 1,
                'content' => $targetVer['content'],
                'saved_by' => $user['name'],
                'note' => 'Restored v' . $targetVer['version_number'],
                'created_at' => $now,
            ]);
            grace_save_store($store);
            $updated = $store['files'][$idx];
            $updated['canEdit'] = true;
            grace_json(['file' => $updated]);
        }
    }
    grace_json(['error' => 'File not found.'], 404);
}

// DATA TOOLS OVERVIEW
if ($action === 'data_overview') {
    $caps = grace_role_caps($user['role']);
    if (empty($caps['canAccessDbTools'])) {
        grace_json(['error' => 'Access denied: DB Tools registry is restricted for your designation (' . $caps['label'] . ').'], 403);
    }
    grace_json([
        'role' => $user['role'],
        'roleCaps' => $caps,
        'tools' => grace_tool_catalog_for_role($user['role']),
    ]);
}

// DIRECT SAFE TOOL QUERY
if ($action === 'data_query' && $method === 'POST') {
    $tool = (string)($body['tool'] ?? '');
    $params = is_array($body['params'] ?? null) ? $body['params'] : [];
    $res = grace_execute_safe_tool($store, $tool, $params, $user);
    if (!empty($res['denied'])) grace_json($res, 403);
    if (!$res['ok']) grace_json($res, 400);
    grace_json($res);
}

// AI ASK (Strict Tool Calling)
if ($action === 'ai_ask' && $method === 'POST') {
    $prompt = trim((string)($body['prompt'] ?? ''));
    if ($prompt === '') {
        grace_json(['reply' => 'Please enter a question, e.g. *"Make a sales report for November"*.', 'toolCalls' => [], 'dataSets' => []]);
    }
    $intent = grace_detect_intent($prompt);
    if (!empty($intent['blocked'])) {
        grace_json([
            'mode' => 'php-safe',
            'reply' => "**Blocked for safety.**\n\nRaw SQL and write/delete statements are not allowed. Ask in plain English to run one of the approved read-only PHP functions.",
            'toolCalls' => [],
            'dataSets' => [],
        ]);
    }
    if (!empty($intent['unknown'])) {
        grace_json([
            'mode' => 'php-safe',
            'reply' => "I did **not** find a matching safe query for that request, so I will not guess data.\n\nTry:\n- *\"Make a sales report for November\"*\n- *\"Show Q4 budget summary\"*\n- *\"Show overdue invoices\"*\n- *\"Show low stock inventory items\"*\n- *\"Show office contacts\"*\n- *\"Show sales for January 2025\"* (tests empty result)",
            'toolCalls' => [],
            'dataSets' => [],
        ]);
    }
    $res = grace_execute_safe_tool($store, $intent['tool'], $intent['params'], $user);
    grace_json([
        'mode' => 'php-safe',
        'reply' => grace_format_ai_markdown($res),
        'toolCalls' => [[
            'tool' => $res['tool'],
            'params' => $res['params'],
            'ok' => $res['ok'],
            'denied' => !empty($res['denied']),
            'empty' => !empty($res['empty']),
            'rowCount' => $res['rowCount'],
            'error' => $res['error'] ?? null,
        ]],
        'dataSets' => ($res['ok'] && empty($res['empty'])) ? [[
            'tool' => $res['tool'],
            'params' => $res['params'],
            'rows' => $res['rows'],
            'summary' => $res['summary'],
        ]] : [],
    ]);
}

// AI TRANSFORM (Rewrite / Summarize)
if ($action === 'ai_transform' && $method === 'POST') {
    $text = trim((string)($body['text'] ?? ''));
    $act = (string)($body['action'] ?? 'rewrite');
    $sentences = array_values(array_filter(array_map('trim', preg_split('/(?<=[.!?])\s+/', preg_replace('/\s+/', ' ', $text)) ?: [])));
    if ($act === 'summarize') {
        $top = array_slice($sentences, 0, 5);
        $bullets = $top ? implode("\n", array_map(fn($s) => "- $s", $top)) : "- $text";
        grace_json(['result' => "### Executive Summary\n\n$bullets"]);
    }
    $polished = array_map(function ($s) {
        $s = preg_replace('/\b(very|basically|kind of|sort of)\s+/i', '', $s);
        $s = preg_replace('/\bin order to\b/i', 'to', $s);
        $s = preg_replace('/\bdue to the fact that\b/i', 'because', $s);
        return ucfirst(trim($s));
    }, $sentences);
    grace_json(['result' => $polished ? implode(' ', $polished) : $text]);
}

// RESET DEMO WORKSPACE (restricted to Principal & AO; preserves changed passwords!)
if ($action === 'reset_demo' && $method === 'POST') {
    $caps = grace_role_caps($user['role']);
    if (empty($caps['canResetDemo'])) {
        grace_log_audit($store, $user, 'reset_demo', null, [], 'denied', 0);
        grace_save_store($store);
        grace_json(['error' => 'Access denied: only Principal or Administrative Officer (AO) can reset the workspace.'], 403);
    }
    grace_reset_store();
    grace_json(['ok' => true]);
}

grace_json(['error' => "Unknown API action: $action"], 404);
