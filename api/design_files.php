<?php
require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_uploads.php';

$user = current_user();
$pdo = db();

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        if (!in_array($user['role'], ['requesting_office', 'designer', 'pio_head'], true)) {
            json_out(['error' => 'You are not allowed to view design files'], 403);
        }

        $sql =
            'SELECT f.*, r.title AS request_title
             FROM design_files f
             JOIN requests r ON r.id = f.request_id';
        $params = [];

        if ($user['role'] === 'requesting_office') {
            $sql .= ' WHERE r.requesting_office_id = ?';
            $params[] = (int)$user['office_id'];
        } elseif ($user['role'] === 'designer') {
            $sql .= ' WHERE r.designer_id = ?';
            $params[] = (int)$user['id'];
        }

        $sql .= ' ORDER BY f.request_id, f.version_number';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        json_out($stmt->fetchAll());

    case 'POST':
        if ($user['role'] !== 'designer') {
            json_out(['error' => 'Only a designer can upload a design file'], 403);
        }

        $request_id = (int)($_POST['request_id'] ?? 0);

        if ($request_id < 1) {
            json_out(['error' => 'Enter request_id in form-data'], 422);
        }

        $pdo->beginTransaction();

        $stmt = $pdo->prepare(
            'SELECT id, designer_id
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

        if ((int)$request['designer_id'] !== (int)$user['id']) {
            $pdo->rollBack();
            json_out(['error' => 'You can upload only to a request assigned to you'], 403);
        }

        // Initialize before try so catch can safely check it.
        $file_path = null;

        try {
            $file_path = save_design_upload();

            $version_stmt = $pdo->prepare(
                'SELECT COALESCE(MAX(version_number), 0) + 1
                 FROM design_files
                 WHERE request_id = ?'
            );
            $version_stmt->execute([$request_id]);
            $version_number = (int)$version_stmt->fetchColumn();

            $insert = $pdo->prepare(
                'INSERT INTO design_files
                    (request_id, version_number, file_path, uploaded_by)
                 VALUES (?, ?, ?, ?)'
            );
            $insert->execute([
                $request_id,
                $version_number,
                $file_path,
                (int)$user['id']
            ]);

            $file_id = (int)$pdo->lastInsertId();
            $pdo->commit();

            json_out([
                'message' => 'Design file uploaded',
                'id' => $file_id,
                'version_number' => $version_number,
                'file_path' => $file_path
            ], 201);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }

            if ($file_path !== null) {
                remove_design_upload($file_path);
            }

            throw $e;
        }

    case 'PUT':
        if ($user['role'] !== 'pio_head') {
            json_out(['error' => 'Only the PIO head can edit a design file record'], 403);
        }

        $id = (int)($_GET['id'] ?? 0);
        $data = json_in();
        $version_number = (int)($data['version_number'] ?? 0);

        if ($id < 1 || $version_number < 1) {
            json_out([
                'error' => 'Enter id in the URL and a positive version_number in the body'
            ], 422);
        }

        $stmt = $pdo->prepare(
            'SELECT id, request_id
             FROM design_files
             WHERE id = ?'
        );
        $stmt->execute([$id]);
        $file = $stmt->fetch();

        if (!$file) {
            json_out(['error' => 'Design file not found'], 404);
        }

        $check = $pdo->prepare(
            'SELECT id
             FROM design_files
             WHERE request_id = ?
               AND version_number = ?
               AND id <> ?'
        );
        $check->execute([
            (int)$file['request_id'],
            $version_number,
            $id
        ]);

        if ($check->fetch()) {
            json_out(['error' => 'That version number is already used'], 409);
        }

        $update = $pdo->prepare(
            'UPDATE design_files
             SET version_number = ?
             WHERE id = ?'
        );
        $update->execute([$version_number, $id]);

        json_out(['message' => 'Design file record updated']);

    case 'DELETE':
        $id = (int)($_GET['id'] ?? 0);

        if ($id < 1) {
            json_out(['error' => 'Enter a valid id in ?id='], 422);
        }

        $stmt = $pdo->prepare(
            'SELECT f.*, r.designer_id
             FROM design_files f
             JOIN requests r ON r.id = f.request_id
             WHERE f.id = ?'
        );
        $stmt->execute([$id]);
        $file = $stmt->fetch();

        if (!$file) {
            json_out(['error' => 'Design file not found'], 404);
        }

        $allowed = $user['role'] === 'pio_head' ||
            (
                $user['role'] === 'designer' &&
                (int)$file['designer_id'] === (int)$user['id'] &&
                (int)$file['uploaded_by'] === (int)$user['id']
            );

        if (!$allowed) {
            json_out(['error' => 'You are not allowed to delete this design file'], 403);
        }

        $delete = $pdo->prepare('DELETE FROM design_files WHERE id = ?');
        $delete->execute([$id]);

        remove_design_upload((string)$file['file_path']);

        json_out(['message' => 'Design file deleted']);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}