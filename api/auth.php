<?php
require __DIR__ . '/_db.php';

switch ($_SERVER['REQUEST_METHOD']) {
    case 'POST':
        $data = json_in();
        $email = trim((string)($data['email'] ?? ''));
        $password = (string)($data['password'] ?? '');

        if ($email === '' || $password === '') {
            json_out(['error' => 'Email and password are required'], 422);
        }

        $stmt = db()->prepare(
            'SELECT id, full_name, email, password_hash, role, office_id
             FROM users
             WHERE email = ?'
        );
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password_hash'])) {
            json_out(['error' => 'Email or password is incorrect'], 401);
        }

        if (session_status() !== PHP_SESSION_ACTIVE) {
            session_start();
        }

        session_regenerate_id(true);
        unset($user['password_hash']);
        $_SESSION['user'] = $user;

        json_out(['message' => 'Login successful', 'user' => $user]);

    case 'DELETE':
        if (session_status() !== PHP_SESSION_ACTIVE) {
            session_start();
        }

        $_SESSION = [];
        session_destroy();

        json_out(['message' => 'Logged out']);

    default:
        json_out(['error' => 'Use POST to log in or DELETE to log out'], 405);
}