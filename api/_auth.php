<?php
require_once __DIR__ . '/_db.php';

function current_user(): array {
    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_start();
    }

    if (!isset($_SESSION['user'])) {
        json_out(['error' => 'Please log in first'], 401);
    }

    return $_SESSION['user'];
}

function require_role(string ...$allowed_roles): array {
    $user = current_user();

    if (!in_array($user['role'], $allowed_roles, true)) {
        json_out(['error' => 'You are not allowed to do that'], 403);
    }

    return $user;
}