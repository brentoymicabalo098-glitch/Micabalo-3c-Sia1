<?php
require __DIR__ . '/_db.php';
require __DIR__ . '/_auth.php';
require __DIR__ . '/_rules.php';

$user = current_user();

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        if ($user['role'] === 'pio_head') {
            $stmt = db()->query(
                'SELECT revisions.*
                 FROM revisions
                 ORDER BY revisions.request_id, revisions.round_number'
            );
            json_out($stmt->fetchAll());
        }

        if ($user['role'] === 'requesting_office') {
            $stmt = db()->prepare(
                'SELECT revisions.*
                 FROM revisions
                 JOIN requests ON requests.id = revisions.request_id
                 WHERE requests.requesting_office_id = ?
                 ORDER BY revisions.request_id, revisions.round_number'
            );
            $stmt->execute([$user['office_id']]);
            json_out($stmt->fetchAll());
        }

        if ($user['role'] === 'designer') {
            $stmt = db()->prepare(
                'SELECT revisions.*
                 FROM revisions
                 JOIN requests ON requests.id = revisions.request_id
                 WHERE requests.designer_id = ?
                 ORDER BY revisions.request_id, revisions.round_number'
            );
            $stmt->execute([$user['id']]);
            json_out($stmt->fetchAll());
        }

        json_out(['error' => 'You are not allowed to view revisions'], 403);

    case 'POST':
        $user = require_role('requesting_office');
        $data = json_in();

        $request_id = (int)($data['request_id'] ?? 0);
        $feedback = trim((string)($data['feedback'] ?? ''));

        if ($request_id < 1 || $feedback === '') {
            json_out(['error' => 'Enter a request_id and feedback'], 422);
        }

        $pdo = db();
        $pdo->beginTransaction();

        $stmt = $pdo->prepare(
            'SELECT id, requesting_office_id, status, revision_rounds_allowed
             FROM requests
             WHERE id = ?
             FOR UPDATE'
        );
        $stmt->execute([$request_id]);
        $request = $stmt->fetch();

        if (!$request) {
            $pdo->rollBack();
            json_out(['error' => 'Request not found'], 404);
        }

        if ((int)$request['requesting_office_id'] !== (int)$user['office_id']) {
            $pdo->rollBack();
            json_out(['error' => 'You can only give feedback on your own office requests'], 403);
        }

        if (in_array($request['status'], ['approved', 'completed'], true)) {
            $pdo->rollBack();
            json_out(['error' => 'This request is already finished'], 409);
        }

        $rounds = check_revision_limit($pdo, $request);
        $round_number = $rounds['used'] + 1;

        $stmt = $pdo->prepare(
            'INSERT INTO revisions (request_id, round_number, feedback, requested_by)
             VALUES (?, ?, ?, ?)'
        );
        $stmt->execute([
            $request_id,
            $round_number,
            $feedback,
            $user['id']
        ]);

        $stmt = $pdo->prepare(
            "UPDATE requests SET status = 'revision_requested' WHERE id = ?"
        );
        $stmt->execute([$request_id]);

        $revision_id = (int)$pdo->lastInsertId();
        $pdo->commit();

        json_out([
            'message' => 'Feedback saved',
            'revision_id' => $revision_id,
            'round_number' => $round_number,
            'allowed_rounds' => $rounds['allowed']
        ], 201);

    default:
        json_out(['error' => 'This endpoint currently supports GET and POST'], 405);
}