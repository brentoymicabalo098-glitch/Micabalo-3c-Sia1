<?php
require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_auth.php';

$user = require_role('pio_head');
$pdo = db();

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    json_out(['error' => 'Use GET for the turnaround report'], 405);
}

$requests = $pdo->query(
    "SELECT r.id AS request_id, r.title, r.created_at, r.completed_at,
            DATEDIFF(r.completed_at, r.created_at) AS turnaround_days,
            d.id AS designer_id, d.full_name AS designer_name
     FROM requests r
     LEFT JOIN users d ON d.id = r.designer_id
     WHERE r.status = 'completed' AND r.completed_at IS NOT NULL
     ORDER BY r.completed_at DESC"
)->fetchAll();

$designers = $pdo->query(
    "SELECT d.id AS designer_id, d.full_name AS designer_name,
            COUNT(r.id) AS completed_requests,
            ROUND(AVG(DATEDIFF(r.completed_at, r.created_at)), 2)
                AS average_turnaround_days
     FROM users d
     LEFT JOIN requests r
       ON r.designer_id = d.id
      AND r.status = 'completed'
      AND r.completed_at IS NOT NULL
     WHERE d.role = 'designer'
     GROUP BY d.id, d.full_name
     ORDER BY d.full_name"
)->fetchAll();

json_out([
    'requests' => $requests,
    'designers' => $designers
]);