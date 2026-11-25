<?php
require __DIR__ . '/_db.php';
require __DIR__ . '/_auth.php';

$pio = require_role('pio_head');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => 'Use POST to approve an extra round'], 405);
}

$data = json_in();
$request_id = (int)($data['request_id'] ?? 0);

if ($request_id < 1) {
    json_out(['error' => 'Enter a request_id'], 422);
}

$stmt = db()->prepare('SELECT id FROM requests WHERE id = ?');
$stmt->execute([$request_id]);

if (!$stmt->fetch()) {
    json_out(['error' => 'Request not found'], 404);
}

$stmt = db()->prepare(
    'INSERT INTO revision_approvals (request_id, approved_by, extra_rounds)
     VALUES (?, ?, 1)'
);
$stmt->execute([$request_id, $pio['id']]);

json_out([
    'message' => 'One extra revision round approved',
    'approval_id' => (int)db()->lastInsertId()
], 201);