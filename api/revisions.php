<?php
require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';

$user = current_user();
$pdo = db();
$method = $_SERVER['REQUEST_METHOD'];

function find_revision_for_update(PDO $pdo, int $id): ?array
{
    $stmt = $pdo->prepare(
        'SELECT v.*, r.requesting_office_id, r.status AS request_status
         FROM revisions v
         JOIN requests r ON r.id = v.request_id
         WHERE v.id = ?
         FOR UPDATE'
    );
    $stmt->execute([$id]);

    $revision = $stmt->fetch();
    return $revision ?: null;
}

function can_manage_revision(array $user, array $revision): bool
{
    if ($user['role'] === 'pio_head') {
        return true;
    }

    return $user['role'] === 'requesting_office'
        && (int)$revision['requesting_office_id'] === (int)$user['office_id'];
}

switch ($method) {
    case 'GET':
        if ($user['role'] === 'pio_head') {
            $stmt = $pdo->prepare(
                'SELECT * FROM revisions ORDER BY request_id, round_number'
            );
            $stmt->execute();
            json_out($stmt->fetchAll());
        }

        if ($user['role'] === 'requesting_office') {
            $stmt = $pdo->prepare(
                'SELECT v.*
                 FROM revisions v
                 JOIN requests r ON r.id = v.request_id
                 WHERE r.requesting_office_id = ?
                 ORDER BY v.request_id, v.round_number'
            );
            $stmt->execute([(int)$user['office_id']]);
            json_out($stmt->fetchAll());
        }

        if ($user['role'] === 'designer') {
            $stmt = $pdo->prepare(
                'SELECT v.*
                 FROM revisions v
                 JOIN requests r ON r.id = v.request_id
                 WHERE r.designer_id = ?
                 ORDER BY v.request_id, v.round_number'
            );
            $stmt->execute([(int)$user['id']]);
            json_out($stmt->fetchAll());
        }

        json_out(['error' => 'You are not allowed to view revisions'], 403);

    case 'POST':
        if ($user['role'] !== 'requesting_office') {
            json_out(['error' => 'Only a requesting office can submit feedback'], 403);
        }

        $data = json_in();
        $request_id = (int)($data['request_id'] ?? 0);
        $feedback = trim((string)($data['feedback'] ?? ''));

        if ($request_id < 1 || $feedback === '') {
            json_out(['error' => 'Enter request_id and feedback'], 422);
        }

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
            json_out([
                'error' => 'You can give feedback only on your own office requests'
            ], 403);
        }

        if (in_array($request['status'], ['approved', 'completed'], true)) {
            $pdo->rollBack();
            json_out(['error' => 'This request is already finished'], 409);
        }

        $limit = revision_limit_state(
            $pdo,
            $request_id,
            (int)$request['revision_rounds_allowed']
        );

        if ($limit['used'] >= $limit['allowed']) {
            $pdo->rollBack();
            json_out([
                'error' => 'Revision limit reached. Ask the PIO head to approve an extra round.',
                'used' => $limit['used'],
                'allowed' => $limit['allowed']
            ], 409);
        }

        $next = $pdo->prepare(
            'SELECT COALESCE(MAX(round_number), 0) + 1
             FROM revisions
             WHERE request_id = ?'
        );
        $next->execute([$request_id]);
        $round_number = (int)$next->fetchColumn();

        $insert = $pdo->prepare(
            'INSERT INTO revisions (request_id, round_number, feedback, requested_by)
             VALUES (?, ?, ?, ?)'
        );
        $insert->execute([
            $request_id,
            $round_number,
            $feedback,
            (int)$user['id']
        ]);

        // Capture the new ID immediately after INSERT.
        $revision_id = (int)$pdo->lastInsertId();

        $update = $pdo->prepare(
            "UPDATE requests
             SET status = 'revision_requested'
             WHERE id = ?"
        );
        $update->execute([$request_id]);

        $pdo->commit();

        json_out([
            'message' => 'Feedback saved',
            'revision_id' => $revision_id,
            'round_number' => $round_number,
            'allowed_rounds' => $limit['allowed']
        ], 201);

    case 'PUT':
        if (!in_array($user['role'], ['requesting_office', 'pio_head'], true)) {
            json_out(['error' => 'You are not allowed to edit feedback'], 403);
        }

        $id = (int)($_GET['id'] ?? 0);
        $data = json_in();
        $feedback = trim((string)($data['feedback'] ?? ''));

        if ($id < 1 || $feedback === '') {
            json_out([
                'error' => 'Enter id in the URL and feedback in the body'
            ], 422);
        }

        $pdo->beginTransaction();
        $revision = find_revision_for_update($pdo, $id);

        if (!$revision) {
            $pdo->rollBack();
            json_out(['error' => 'Revision not found'], 404);
        }

        if (!can_manage_revision($user, $revision)) {
            $pdo->rollBack();
            json_out(['error' => 'You can edit only your own office feedback'], 403);
        }

        if (
            $user['role'] !== 'pio_head' &&
            in_array($revision['request_status'], ['approved', 'completed'], true)
        ) {
            $pdo->rollBack();
            json_out(['error' => 'This request is already finished'], 409);
        }

        $update = $pdo->prepare(
            'UPDATE revisions SET feedback = ? WHERE id = ?'
        );
        $update->execute([$feedback, $id]);

        $pdo->commit();
        json_out(['message' => 'Feedback updated']);

    case 'DELETE':
        if (!in_array($user['role'], ['requesting_office', 'pio_head'], true)) {
            json_out(['error' => 'You are not allowed to delete feedback'], 403);
        }

        $id = (int)($_GET['id'] ?? 0);

        if ($id < 1) {
            json_out(['error' => 'Enter a valid id in ?id='], 422);
        }

        $pdo->beginTransaction();
        $revision = find_revision_for_update($pdo, $id);

        if (!$revision) {
            $pdo->rollBack();
            json_out(['error' => 'Revision not found'], 404);
        }

        if (!can_manage_revision($user, $revision)) {
            $pdo->rollBack();
            json_out(['error' => 'You can delete only your own office feedback'], 403);
        }

        if (
            $user['role'] !== 'pio_head' &&
            in_array($revision['request_status'], ['approved', 'completed'], true)
        ) {
            $pdo->rollBack();
            json_out(['error' => 'This request is already finished'], 409);
        }

        $latest = $pdo->prepare(
            'SELECT MAX(round_number)
             FROM revisions
             WHERE request_id = ?'
        );
        $latest->execute([(int)$revision['request_id']]);

        if ((int)$latest->fetchColumn() !== (int)$revision['round_number']) {
            $pdo->rollBack();
            json_out(['error' => 'Only the latest revision can be deleted'], 409);
        }

        $delete = $pdo->prepare('DELETE FROM revisions WHERE id = ?');
        $delete->execute([$id]);

        $pdo->commit();
        json_out(['message' => 'Revision deleted']);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}