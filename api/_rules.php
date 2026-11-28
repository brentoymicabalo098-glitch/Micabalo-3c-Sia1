<?php
require_once __DIR__ . '/_db.php';

function revision_limit_state(PDO $pdo, int $request_id, int $base_allowed): array
{
    $stmt = $pdo->prepare(
        'SELECT COUNT(*) FROM revisions WHERE request_id = ?'
    );
    $stmt->execute([$request_id]);
    $used = (int)$stmt->fetchColumn();

    $stmt = $pdo->prepare(
        'SELECT COALESCE(SUM(extra_rounds), 0)
         FROM revision_approvals
         WHERE request_id = ?'
    );
    $stmt->execute([$request_id]);
    $extra = (int)$stmt->fetchColumn();

    return [
        'used' => $used,
        'allowed' => $base_allowed + $extra
    ];
}