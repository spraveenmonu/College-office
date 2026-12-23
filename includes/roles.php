<?php
/**
 * Grace Office — Designation-Based Role Definitions & RBAC Matrix
 * Roles: principal, ao, hod, office, advisor, staffs
 */

function grace_role_definitions(): array {
    return [
        'principal' => [
            'label' => 'Principal',
            'rank' => 6,
            'short' => 'Full Executive Authority',
            'canViewFinance' => true,
            'canViewPayroll' => true,
            'canViewBudgets' => true,
            'canViewInvoices' => true,
            'canViewSales' => true,
            'canViewAuditLogs' => true,
            'canViewEmployeeEmails' => true,
            'canViewUnitCosts' => true,
            'canViewDeptBudgets' => true,
            'canDeleteAnyFile' => true,
            'canResetDemo' => true,
            'canAccessDbTools' => true,
            'modules' => ['docs', 'sheets', 'slides', 'notes'],
            'summary' => 'Full access to all modules, finance, payroll, audit logs, and workspace administration.',
        ],
        'ao' => [
            'label' => 'Administrative Officer (AO)',
            'rank' => 5,
            'short' => 'Senior Admin & Finance',
            'canViewFinance' => true,
            'canViewPayroll' => true,
            'canViewBudgets' => true,
            'canViewInvoices' => true,
            'canViewSales' => true,
            'canViewAuditLogs' => false,
            'canViewEmployeeEmails' => true,
            'canViewUnitCosts' => true,
            'canViewDeptBudgets' => true,
            'canDeleteAnyFile' => true,
            'canResetDemo' => true,
            'canAccessDbTools' => true,
            'modules' => ['docs', 'sheets', 'slides', 'notes'],
            'summary' => 'Sales, budgets, invoices, payroll, inventory & staff records. Audit logs restricted to Principal.',
        ],
        'hod' => [
            'label' => 'Head of Department (HOD)',
            'rank' => 4,
            'short' => 'Department Leadership',
            'canViewFinance' => false,
            'canViewPayroll' => false,
            'canViewBudgets' => true,
            'canViewInvoices' => false,
            'canViewSales' => false,
            'canViewAuditLogs' => false,
            'canViewEmployeeEmails' => true,
            'canViewUnitCosts' => true,
            'canViewDeptBudgets' => true,
            'canDeleteAnyFile' => false,
            'canResetDemo' => false,
            'canAccessDbTools' => true,
            'modules' => ['docs', 'sheets', 'slides', 'notes'],
            'summary' => 'Department budgets, faculty directory, inventory & notices. No payroll, sales totals, invoices or audit logs.',
        ],
        'office' => [
            'label' => 'Office Administration',
            'rank' => 3,
            'short' => 'Front Office & Billing',
            'canViewFinance' => false,
            'canViewPayroll' => false,
            'canViewBudgets' => false,
            'canViewInvoices' => true,
            'canViewSales' => false,
            'canViewAuditLogs' => false,
            'canViewEmployeeEmails' => true,
            'canViewUnitCosts' => true,
            'canViewDeptBudgets' => false,
            'canDeleteAnyFile' => false,
            'canResetDemo' => false,
            'canAccessDbTools' => true,
            'modules' => ['docs', 'sheets', 'slides', 'notes'],
            'summary' => 'Invoices, inventory, directory & notices. No payroll, budgets, sales reports or audit logs.',
        ],
        'advisor' => [
            'label' => 'Advisor',
            'rank' => 2,
            'short' => 'Academic / Class Advisor',
            'canViewFinance' => false,
            'canViewPayroll' => false,
            'canViewBudgets' => false,
            'canViewInvoices' => false,
            'canViewSales' => false,
            'canViewAuditLogs' => false,
            'canViewEmployeeEmails' => false,
            'canViewUnitCosts' => false,
            'canViewDeptBudgets' => false,
            'canDeleteAnyFile' => false,
            'canResetDemo' => false,
            'canAccessDbTools' => true,
            'modules' => ['docs', 'sheets', 'slides', 'notes'],
            'summary' => 'Faculty directory (no emails), dept summary (no budgets), inventory (no costs) & notices.',
        ],
        'staffs' => [
            'label' => 'Staffs',
            'rank' => 1,
            'short' => 'General Staff Access',
            'canViewFinance' => false,
            'canViewPayroll' => false,
            'canViewBudgets' => false,
            'canViewInvoices' => false,
            'canViewSales' => false,
            'canViewAuditLogs' => false,
            'canViewEmployeeEmails' => false,
            'canViewUnitCosts' => false,
            'canViewDeptBudgets' => false,
            'canDeleteAnyFile' => false,
            'canResetDemo' => false,
            'canAccessDbTools' => false,
            'modules' => ['docs', 'sheets', 'notes'],
            'summary' => 'Word, Excel & Notes only (no PowerPoint decks or DB Tools panel). Contacts, notices & basic stock view only.',
        ],
    ];
}

function grace_normalize_role(?string $role): string {
    $r = strtolower(trim((string)$role));
    $map = [
        'admin' => 'principal',
        'manager' => 'ao',
        'staff' => 'staffs',
    ];
    $r = $map[$r] ?? $r;
    $defs = grace_role_definitions();
    return isset($defs[$r]) ? $r : 'staffs';
}

function grace_role_caps(string $role): array {
    $r = grace_normalize_role($role);
    $defs = grace_role_definitions();
    return $defs[$r];
}

function grace_can_use_module(string $role, string $mod): bool {
    $caps = grace_role_caps($role);
    return in_array($mod, $caps['modules'], true);
}

function grace_can_see_announcement(array $ann, string $role): bool {
    $r = grace_normalize_role($role);
    $vis = strtolower((string)($ann['visibility'] ?? 'all'));
    if ($vis === 'all' || $vis === 'staffs') return true;
    $rank = grace_role_caps($r)['rank'];
    $reqMap = [
        'principal' => 6,
        'admin' => 6,
        'ao' => 5,
        'manager' => 5,
        'hod' => 4,
        'office' => 3,
        'advisor' => 2,
    ];
    $req = $reqMap[$vis] ?? 1;
    return $rank >= $req;
}

function grace_can_view_file_rbac(array $file, array $user): bool {
    $role = grace_normalize_role($user['role'] ?? 'staffs');
    $uid = (int)($user['id'] ?? 0);
    if ((int)($file['owner_id'] ?? 0) === $uid) return true;
    $vis = strtolower((string)($file['visibility'] ?? 'org'));
    if ($vis === 'private') return false;
    if ($role === 'principal') return true;
    if ($role === 'ao' && $vis !== 'principal') return true;
    if ($vis === 'org') return true;
    if ($vis === 'department') {
        return strtolower((string)($file['department'] ?? '')) === strtolower((string)($user['department'] ?? ''));
    }
    return false;
}

function grace_can_delete_file_rbac(array $file, array $user): bool {
    $role = grace_normalize_role($user['role'] ?? 'staffs');
    $caps = grace_role_caps($role);
    if (!empty($caps['canDeleteAnyFile'])) {
        if ($role === 'ao' && strtolower((string)($file['visibility'] ?? '')) === 'principal') {
            return false;
        }
        return true;
    }
    if ((int)($file['owner_id'] ?? 0) === (int)($user['id'] ?? 0)) {
        return true;
    }
    if ($role === 'hod' && strtolower((string)($file['department'] ?? '')) === strtolower((string)($user['department'] ?? ''))) {
        return strtolower((string)($file['visibility'] ?? '')) === 'department';
    }
    return false;
}
