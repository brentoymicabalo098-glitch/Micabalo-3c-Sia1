<?php
require_once __DIR__ . '/_db.php';

function check_revision_limit(PDO $pdo, array $request): array {
    $stmt = $pdo->prepare(
        'SELECT COUNT(*) FROM revisions WHERE request_id = ?'
    );
    $stmt->execute([(int)$request['id']]);
    $used = (int)$stmt->fetchColumn();

    $stmt = $pdo->prepare(
        'SELECT COALESCE(SUM(extra_rounds), 0)
         FROM revision_approvals
         WHERE request_id = ?'
    );
    $stmt->execute([(int)$request['id']]);
    $extra = (int)$stmt->fetchColumn();

    $allowed = (int)$request['revision_rounds_allowed'] + $extra;

    if ($used >= $allowed) {
        json_out([
            'error' => 'Revision limit reached. Ask the PIO head to approve an extra round.',
            'used' => $used,
            'allowed' => $allowed
        ], 409);
    }

    return [
        'used' => $used,
        'allowed' => $allowed
    ];
}