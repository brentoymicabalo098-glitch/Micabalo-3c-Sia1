<?php
require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_auth.php';

// This status endpoint is available only to signed-in system roles.
require_role('requesting_office', 'designer', 'pio_head');

try {
    $check = db()->prepare('SELECT 1');
    $check->execute();
    json_out(['api' => 'ok', 'db' => 'ok']);
} catch (Throwable $e) {
    error_log($e->getMessage());
    json_out(['api' => 'ok', 'db' => 'error'], 503);
}