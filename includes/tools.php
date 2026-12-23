<?php
/**
 * Grace Office — Strict Safe AI Tool Registry & Designation RBAC Gateway (PHP)
 * 10 pre-written read-only functions enforced by designation roles:
 * principal, ao, hod, office, advisor, staffs
 */
require_once __DIR__ . '/roles.php';

function grace_fmt_money($n): string {
    return '$' . number_format((float)$n, 0, '.', ',');
}

function grace_normalize_month(?string $input): ?string {
    if (!$input) return null;
    $raw = strtolower(trim($input));
    if (preg_match('/^\d{4}-\d{2}$/', $raw)) return $raw;

    $months = [
        'january' => '01', 'jan' => '01',
        'february' => '02', 'feb' => '02',
        'march' => '03', 'mar' => '03',
        'april' => '04', 'apr' => '04',
        'may' => '05',
        'june' => '06', 'jun' => '06',
        'july' => '07', 'jul' => '07',
        'august' => '08', 'aug' => '08',
        'september' => '09', 'sept' => '09', 'sep' => '09',
        'october' => '10', 'oct' => '10',
        'november' => '11', 'nov' => '11',
        'december' => '12', 'dec' => '12',
    ];
    $year = '2026';
    if (preg_match('/(20\d{2})/', $raw, $ym)) {
        $year = $ym[1];
    }
    foreach ($months as $name => $num) {
        if (str_contains($raw, $name)) {
            return "$year-$num";
        }
    }
    return null;
}

function grace_tool_definitions(): array {
    return [
        ['name' => 'get_sales', 'description' => 'Sales records & totals filtered by month (YYYY-MM) or region. Principal & AO only.', 'allowedRoles' => ['principal', 'ao']],
        ['name' => 'get_budget', 'description' => 'Department budget allocations, spending & status. Principal, AO & HOD (own dept).', 'allowedRoles' => ['principal', 'ao', 'hod']],
        ['name' => 'get_invoices', 'description' => 'Client invoices with amounts, due dates & status. Principal, AO & Office.', 'allowedRoles' => ['principal', 'ao', 'office']],
        ['name' => 'get_payroll', 'description' => 'Confidential employee salaries & bonuses. Principal & AO only.', 'allowedRoles' => ['principal', 'ao']],
        ['name' => 'get_employees', 'description' => 'Employee directory (emails hidden from Advisor). Excludes Staffs.', 'allowedRoles' => ['principal', 'ao', 'hod', 'office', 'advisor']],
        ['name' => 'get_department_summary', 'description' => 'Department headcount & leads (budgets visible to Principal, AO & HOD).', 'allowedRoles' => ['principal', 'ao', 'hod', 'office', 'advisor', 'staffs']],
        ['name' => 'get_inventory', 'description' => 'Office & IT inventory stock levels (unit cost hidden from Advisor & Staffs).', 'allowedRoles' => ['principal', 'ao', 'hod', 'office', 'advisor', 'staffs']],
        ['name' => 'get_contacts', 'description' => 'Campus & office directory contacts (Principal, AO, Office, HOD, Advisor, IT).', 'allowedRoles' => ['principal', 'ao', 'hod', 'office', 'advisor', 'staffs']],
        ['name' => 'get_announcements', 'description' => 'Official college office notices filtered by designation rank.', 'allowedRoles' => ['principal', 'ao', 'hod', 'office', 'advisor', 'staffs']],
        ['name' => 'get_audit_logs', 'description' => 'Security audit logs of allowed & denied tool calls. STRICTLY Principal only.', 'allowedRoles' => ['principal']],
    ];
}

function grace_tool_catalog_for_role(string $role): array {
    $norm = grace_normalize_role($role);
    $out = [];
    foreach (grace_tool_definitions() as $t) {
        $t['accessible'] = in_array($norm, $t['allowedRoles'], true);
        $out[] = $t;
    }
    return $out;
}

function grace_execute_safe_tool(array &$store, string $toolName, array $params, array $user): array {
    $defs = [];
    foreach (grace_tool_definitions() as $d) {
        $defs[$d['name']] = $d;
    }
    if (!isset($defs[$toolName])) {
        grace_log_audit($store, $user, 'ai_tool_call', $toolName, $params, 'error', 0);
        grace_save_store($store);
        return ['ok' => false, 'error' => "Unknown tool \"$toolName\".", 'tool' => $toolName, 'params' => $params, 'rows' => [], 'rowCount' => 0];
    }

    $role = grace_normalize_role($user['role'] ?? 'staffs');
    $caps = grace_role_caps($role);
    $allowed = $defs[$toolName]['allowedRoles'];
    if (!in_array($role, $allowed, true)) {
        grace_log_audit($store, $user, 'ai_tool_call', $toolName, $params, 'denied', 0);
        grace_save_store($store);
        return [
            'ok' => false,
            'denied' => true,
            'error' => "Access denied: your designation ({$caps['label']}) does not have permission to call $toolName. Allowed: " . implode(', ', $allowed) . '.',
            'tool' => $toolName,
            'params' => $params,
            'rows' => [],
            'rowCount' => 0,
        ];
    }

    $rows = [];
    $summary = null;

    switch ($toolName) {
        case 'get_sales':
            $m = isset($params['month']) && $params['month'] !== '' ? (grace_normalize_month((string)$params['month']) ?? trim((string)$params['month'])) : null;
            $r = isset($params['region']) && $params['region'] !== '' ? strtolower(trim((string)$params['region'])) : null;
            foreach ($store['sales'] as $s) {
                if ($m && $s['month'] !== $m) continue;
                if ($r && strtolower($s['region']) !== $r) continue;
                $rows[] = $s;
            }
            usort($rows, fn($a, $b) => strcmp($a['date'], $b['date']));
            if ($rows) {
                $rev = array_sum(array_column($rows, 'revenue'));
                $units = array_sum(array_column($rows, 'units'));
                $byRegion = [];
                foreach ($rows as $row) {
                    $byRegion[$row['region']] = ($byRegion[$row['region']] ?? 0) + $row['revenue'];
                }
                arsort($byRegion);
                $summary = [
                    'transactions' => count($rows),
                    'total_units' => $units,
                    'total_revenue' => $rev,
                    'average_deal' => round($rev / count($rows)),
                    'top_region' => array_key_first($byRegion) ?? '',
                    'filter_month' => $m ?? 'All available',
                ];
            }
            break;

        case 'get_budget':
            $q = isset($params['quarter']) && $params['quarter'] !== '' ? strtoupper(trim((string)$params['quarter'])) : null;
            $d = isset($params['department']) && $params['department'] !== '' ? strtolower(trim((string)$params['department'])) : null;
            // HOD is restricted strictly to their own department budget!
            if ($role === 'hod' && !empty($user['department'])) {
                $d = strtolower(trim((string)$user['department']));
            }
            foreach ($store['budgets'] as $b) {
                if ($q && strtoupper($b['quarter']) !== $q) continue;
                if ($d && strtolower($b['department']) !== $d) continue;
                $b['remaining'] = $b['allocated'] - $b['spent'];
                $rows[] = $b;
            }
            if ($rows) {
                $alloc = array_sum(array_column($rows, 'allocated'));
                $spent = array_sum(array_column($rows, 'spent'));
                $over = count(array_filter($rows, fn($x) => $x['spent'] > $x['allocated']));
                $summary = [
                    'records' => count($rows),
                    'total_allocated' => $alloc,
                    'total_spent' => $spent,
                    'total_remaining' => $alloc - $spent,
                    'over_budget_count' => $over,
                ];
            }
            break;

        case 'get_invoices':
            $st = isset($params['status']) && $params['status'] !== '' ? strtolower(trim((string)$params['status'])) : null;
            $m = isset($params['month']) && $params['month'] !== '' ? (grace_normalize_month((string)$params['month']) ?? trim((string)$params['month'])) : null;
            foreach ($store['invoices'] as $iv) {
                if ($st && strtolower($iv['status']) !== $st) continue;
                if ($m && $iv['month'] !== $m) continue;
                $rows[] = $iv;
            }
            if ($rows) {
                $summary = [
                    'invoice_count' => count($rows),
                    'total_amount' => array_sum(array_column($rows, 'amount')),
                    'paid_count' => count(array_filter($rows, fn($x) => $x['status'] === 'Paid')),
                    'overdue_count' => count(array_filter($rows, fn($x) => $x['status'] === 'Overdue')),
                ];
            }
            break;

        case 'get_payroll':
            $d = isset($params['department']) && $params['department'] !== '' ? strtolower(trim((string)$params['department'])) : null;
            foreach ($store['payroll'] as $p) {
                if ($d && strtolower($p['department']) !== $d) continue;
                $p['total_comp'] = $p['base_salary'] + $p['bonus'];
                $rows[] = $p;
            }
            usort($rows, fn($a, $b) => $b['base_salary'] <=> $a['base_salary']);
            if ($rows) {
                $base = array_sum(array_column($rows, 'base_salary'));
                $bonus = array_sum(array_column($rows, 'bonus'));
                $summary = [
                    'employees' => count($rows),
                    'total_base_salary' => $base,
                    'total_bonus' => $bonus,
                    'total_payroll' => $base + $bonus,
                ];
            }
            break;

        case 'get_employees':
            $d = isset($params['department']) && $params['department'] !== '' ? strtolower(trim((string)$params['department'])) : null;
            foreach ($store['employees'] as $e) {
                if ($d && strtolower($e['department']) !== $d) continue;
                if (empty($caps['canViewEmployeeEmails'])) unset($e['email']);
                $rows[] = $e;
            }
            if ($rows) $summary = ['employee_count' => count($rows)];
            break;

        case 'get_department_summary':
            $d = isset($params['department']) && $params['department'] !== '' ? strtolower(trim((string)$params['department'])) : null;
            foreach ($store['departments'] as $dp) {
                if ($d && strtolower($dp['name']) !== $d) continue;
                $item = ['name' => $dp['name'], 'code' => $dp['code'], 'lead_name' => $dp['lead_name'], 'headcount' => $dp['headcount']];
                if (!empty($caps['canViewDeptBudgets'])) {
                    if ($role !== 'hod' || strtolower($dp['name']) === strtolower((string)($user['department'] ?? ''))) {
                        $item['annual_budget'] = $dp['annual_budget'];
                    }
                }
                $rows[] = $item;
            }
            if ($rows) {
                $summary = ['departments' => count($rows), 'total_headcount' => array_sum(array_column($rows, 'headcount'))];
                if (!empty($caps['canViewDeptBudgets'])) {
                    $bSum = 0;
                    foreach ($rows as $rr) $bSum += (float)($rr['annual_budget'] ?? 0);
                    if ($bSum > 0) $summary['total_annual_budget'] = $bSum;
                }
            }
            break;

        case 'get_inventory':
            $lowOnly = !empty($params['low_stock_only']);
            $cat = isset($params['category']) && $params['category'] !== '' ? strtolower(trim((string)$params['category'])) : null;
            foreach ($store['inventory'] as $i) {
                if ($lowOnly && $i['quantity'] > $i['reorder_level']) continue;
                if ($cat && !str_contains(strtolower($i['category']), $cat)) continue;
                if (empty($caps['canViewUnitCosts'])) {
                    $rows[] = ['sku' => $i['sku'], 'item_name' => $i['item_name'], 'category' => $i['category'], 'quantity' => $i['quantity'], 'reorder_level' => $i['reorder_level'], 'location' => $i['location']];
                } else {
                    $rows[] = $i;
                }
            }
            usort($rows, fn($a, $b) => ($a['quantity'] - $a['reorder_level']) <=> ($b['quantity'] - $b['reorder_level']));
            if ($rows) {
                $summary = [
                    'items' => count($rows),
                    'low_stock_count' => count(array_filter($rows, fn($x) => $x['quantity'] <= $x['reorder_level'])),
                ];
            }
            break;

        case 'get_contacts':
            $cat = isset($params['category']) && $params['category'] !== '' ? strtolower(trim((string)$params['category'])) : null;
            $list = $store['contacts'] ?? [];
            foreach ($list as $c) {
                if ($cat && strtolower($c['category']) !== $cat) continue;
                unset($c['id']);
                $rows[] = $c;
            }
            if ($rows) $summary = ['contact_count' => count($rows)];
            break;

        case 'get_announcements':
            foreach ($store['announcements'] as $a) {
                if (grace_can_see_announcement($a, $role)) {
                    $rows[] = $a;
                }
            }
            if ($rows) $summary = ['announcement_count' => count($rows)];
            break;

        case 'get_audit_logs':
            $lim = max(1, min(50, (int)($params['limit'] ?? 20)));
            foreach (array_slice($store['audit_logs'], 0, $lim) as $log) {
                unset($log['id'], $log['user_id']);
                $rows[] = $log;
            }
            if ($rows) $summary = ['log_count' => count($rows)];
            break;
    }

    $count = count($rows);
    grace_log_audit($store, $user, 'ai_tool_call', $toolName, $params, $count === 0 ? 'empty' : 'allowed', $count);
    grace_save_store($store);

    return [
        'ok' => true,
        'empty' => $count === 0,
        'tool' => $toolName,
        'params' => $params,
        'rows' => $rows,
        'summary' => $summary,
        'rowCount' => $count,
        'message' => $count === 0 ? "No data found in $toolName for the specified filters." : null,
    ];
}

function grace_detect_intent(string $prompt): array {
    $text = strtolower(trim($prompt));
    if (preg_match('/(drop table|delete from|truncate |insert into|update\s+\w+\s+set|select \* from)/i', $text)) {
        return ['blocked' => true];
    }

    $region = null;
    foreach (['north', 'south', 'east', 'west'] as $r) {
        if (preg_match("/\b$r\b/i", $text)) { $region = ucfirst($r); break; }
    }
    $month = null;
    if (preg_match('/(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec)(?:\s*(20\d{2}))?|\b(20\d{2}-\d{2})\b/i', $text, $mm)) {
        $month = grace_normalize_month($mm[0]);
    }
    $department = null;
    foreach (['academics', 'engineering', 'administration', 'office', 'support', 'finance', 'executive', 'sales'] as $d) {
        if (preg_match("/\b$d\b/i", $text)) { $department = ucfirst($d); break; }
    }
    $quarter = null;
    if (preg_match('/\b(q[1-4])\b/i', $text, $qm)) {
        $quarter = strtoupper($qm[1]);
    }

    if (preg_match('/(payroll|salary|salaries|compensation|bonus|paycheck|wages)/i', $text)) {
        return ['tool' => 'get_payroll', 'params' => $department ? ['department' => $department] : []];
    }
    if (preg_match('/(audit|security log|who queried|denied attempt|access log)/i', $text)) {
        return ['tool' => 'get_audit_logs', 'params' => ['limit' => 20]];
    }
    if (preg_match('/(contact|phone|extension|helpdesk|it support|reception|principal office|ao desk)/i', $text)) {
        $cat = null;
        if (preg_match('/principal|executive/i', $text)) $cat = 'executive';
        elseif (preg_match('/\bao\b|admin/i', $text)) $cat = 'admin';
        elseif (preg_match('/office|accounts/i', $text)) $cat = 'office';
        elseif (preg_match('/hod|department/i', $text)) $cat = 'department';
        elseif (preg_match('/advisor|academic/i', $text)) $cat = 'academics';
        elseif (preg_match('/support|it /i', $text)) $cat = 'support';
        return ['tool' => 'get_contacts', 'params' => $cat ? ['category' => $cat] : []];
    }
    if (preg_match('/(invoice|billing|overdue|unpaid|pending payment|receivable)/i', $text)) {
        $p = [];
        if (preg_match('/overdue/i', $text)) $p['status'] = 'Overdue';
        elseif (preg_match('/(pending|unpaid)/i', $text)) $p['status'] = 'Pending';
        elseif (preg_match('/paid/i', $text)) $p['status'] = 'Paid';
        if ($month) $p['month'] = $month;
        return ['tool' => 'get_invoices', 'params' => $p];
    }
    if (preg_match('/(sales|revenue|deals|orders|sold|monthly report)/i', $text)) {
        $p = [];
        if ($month) $p['month'] = $month;
        if ($region) $p['region'] = $region;
        return ['tool' => 'get_sales', 'params' => $p];
    }
    if (preg_match('/(budget|spending|allocated|over budget|expense|fiscal)/i', $text)) {
        $p = [];
        if ($quarter) $p['quarter'] = $quarter;
        if ($department) $p['department'] = $department;
        return ['tool' => 'get_budget', 'params' => $p];
    }
    if (preg_match('/(inventory|stock|low stock|reorder|equipment|laptop|toner|supplies|marker)/i', $text)) {
        $p = [];
        if (preg_match('/(low|reorder|running out|shortage|below)/i', $text)) $p['low_stock_only'] = true;
        return ['tool' => 'get_inventory', 'params' => $p];
    }
    if (preg_match('/(department|headcount|team size|org chart|division)/i', $text)) {
        return ['tool' => 'get_department_summary', 'params' => $department ? ['department' => $department] : []];
    }
    if (preg_match('/(employee|staff list|faculty|directory|who works|colleague|team member)/i', $text)) {
        return ['tool' => 'get_employees', 'params' => $department ? ['department' => $department] : []];
    }
    if (preg_match('/(announcement|news|notice|office hours|memo|schedule)/i', $text)) {
        return ['tool' => 'get_announcements', 'params' => []];
    }
    return ['unknown' => true];
}

function grace_format_ai_markdown(array $res): string {
    if (!$res['ok']) {
        return !empty($res['denied'])
            ? "**Access Denied**\n\n{$res['error']}\n\nThis attempt has been recorded in the security audit log."
            : "**Error:** {$res['error']}";
    }
    if (!empty($res['empty']) || empty($res['rows'])) {
        $pj = json_encode($res['params']);
        return "**No data found.**\n\nI ran `{$res['tool']}($pj)` and it returned **0 rows**. I will not guess or invent figures.\n\n*Tip:* Try **September-December 2026** for sales or **Q3/Q4 2026** for budgets.";
    }
    $tool = $res['tool'];
    $rows = $res['rows'];
    $s = $res['summary'] ?? [];
    $lines = [];

    if ($tool === 'get_sales') {
        $lines[] = "### Sales Report - {$s['filter_month']}";
        $lines[] = "- **Transactions:** {$s['transactions']} • **Units:** {$s['total_units']} • **Total:** " . grace_fmt_money($s['total_revenue']) . " • **Top Region:** {$s['top_region']}";
        $lines[] = '';
        $lines[] = '| Date | Product | Region | Client | Units | Revenue |';
        $lines[] = '| --- | --- | --- | --- | --- | --- |';
        foreach ($rows as $r) $lines[] = "| {$r['date']} | {$r['product']} | {$r['region']} | {$r['client']} | {$r['units']} | " . grace_fmt_money($r['revenue']) . ' |';
    } elseif ($tool === 'get_budget') {
        $lines[] = "### Budget Summary ({$s['records']} items)";
        $lines[] = '- **Allocated:** ' . grace_fmt_money($s['total_allocated']) . ' • **Spent:** ' . grace_fmt_money($s['total_spent']) . ' • **Remaining:** ' . grace_fmt_money($s['total_remaining']);
        $lines[] = '';
        $lines[] = '| Qtr | Department | Category | Allocated | Spent | Remaining | Status |';
        $lines[] = '| --- | --- | --- | --- | --- | --- | --- |';
        foreach ($rows as $r) $lines[] = "| {$r['quarter']} | {$r['department']} | {$r['category']} | " . grace_fmt_money($r['allocated']) . ' | ' . grace_fmt_money($r['spent']) . ' | ' . grace_fmt_money($r['remaining']) . " | {$r['status']} |";
    } elseif ($tool === 'get_invoices') {
        $lines[] = "### Client Invoices ({$s['invoice_count']} found - " . grace_fmt_money($s['total_amount']) . ')';
        $lines[] = '';
        $lines[] = '| Invoice # | Client | Due Date | Amount | Status |';
        $lines[] = '| --- | --- | --- | --- | --- |';
        foreach ($rows as $r) $lines[] = "| {$r['invoice_number']} | {$r['client']} | {$r['due_date']} | " . grace_fmt_money($r['amount']) . " | {$r['status']} |";
    } elseif ($tool === 'get_payroll') {
        $lines[] = '### Confidential Payroll (' . grace_fmt_money($s['total_payroll']) . ')';
        $lines[] = '';
        $lines[] = '| Employee | Department | Base | Bonus | Total |';
        $lines[] = '| --- | --- | --- | --- | --- |';
        foreach ($rows as $r) $lines[] = "| {$r['employee_name']} | {$r['department']} | " . grace_fmt_money($r['base_salary']) . ' | ' . grace_fmt_money($r['bonus']) . ' | ' . grace_fmt_money($r['total_comp']) . ' |';
    } elseif ($tool === 'get_inventory') {
        $lines[] = "### Inventory Status ({$s['items']} item(s), {$s['low_stock_count']} low stock)";
        $lines[] = '';
        $lines[] = '| SKU | Item | Qty | Reorder | Location |';
        $lines[] = '| --- | --- | --- | --- | --- |';
        foreach ($rows as $r) $lines[] = "| {$r['sku']} | {$r['item_name']} | {$r['quantity']} | {$r['reorder_level']} | {$r['location']} |";
    } elseif ($tool === 'get_contacts') {
        $lines[] = "### Office Directory Contacts ({$s['contact_count']})";
        $lines[] = '';
        foreach ($rows as $r) $lines[] = "- **{$r['name']}** - {$r['role']} • **{$r['phone']}** • {$r['location']} ({$r['availability']})";
    } elseif ($tool === 'get_employees') {
        $lines[] = "### Staff & Faculty Directory ({$s['employee_count']})";
        $lines[] = '';
        $lines[] = '| Name | Department | Title | Location | Ext. |';
        $lines[] = '| --- | --- | --- | --- | --- |';
        foreach ($rows as $r) $lines[] = "| {$r['name']} | {$r['department']} | {$r['title']} | {$r['location']} | {$r['extension']} |";
    } elseif ($tool === 'get_department_summary') {
        $lines[] = "### Department Summary ({$s['departments']} depts, {$s['total_headcount']} members)";
        $lines[] = '';
        foreach ($rows as $r) {
            $b = isset($r['annual_budget']) ? ' • Budget: ' . grace_fmt_money($r['annual_budget']) : '';
            $lines[] = "- **{$r['name']} ({$r['code']})** - Lead: {$r['lead_name']} • Members: {$r['headcount']}$b";
        }
    } elseif ($tool === 'get_announcements') {
        $lines[] = "### Official Notices ({$s['announcement_count']})";
        $lines[] = '';
        foreach ($rows as $r) $lines[] = "- **{$r['title']}** ({$r['posted_date']}) - {$r['body']}";
    } elseif ($tool === 'get_audit_logs') {
        $lines[] = "### Security Audit Logs (Principal Only - {$s['log_count']})";
        $lines[] = '';
        foreach (array_slice($rows, 0, 12) as $r) {
            $lines[] = "- `{$r['created_at']}` **{$r['user_role']}** -> `" . ($r['tool_name'] ?? $r['action']) . '` [' . strtoupper($r['status']) . ", {$r['row_count']} rows]";
        }
    }
    return implode("\n", $lines);
}
