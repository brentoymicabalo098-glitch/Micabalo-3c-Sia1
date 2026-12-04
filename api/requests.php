<?php
require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_uploads.php';

$user = current_user();
$pdo = db();
$method = $_SERVER['REQUEST_METHOD'];

function request_date_valid($value): bool
{
    if (!is_string($value)) return false;

    $date = DateTime::createFromFormat('!Y-m-d', $value);
    return $date && $date->format('Y-m-d') === $value;
}

function request_datetime_valid($value): bool
{
    if (!is_string($value)) return false;

    $date = DateTime::createFromFormat('!Y-m-d H:i:s', $value);
    return $date && $date->format('Y-m-d H:i:s') === $value;
}

switch ($method) {
    case 'GET':
        if (!in_array($user['role'], ['requesting_office', 'designer', 'pio_head'], true)) {
            json_out(['error' => 'You are not allowed to view requests'], 403);
        }

        $where = [];
        $params = [];

        if ($user['role'] === 'requesting_office') {
            $where[] = 'r.requesting_office_id = ?';
            $params[] = (int)$user['office_id'];
        } elseif ($user['role'] === 'designer') {
            $where[] = 'r.designer_id = ?';
            $params[] = (int)$user['id'];
        }

        $search = trim((string)($_GET['q'] ?? ''));
        if ($search !== '') {
            $where[] = '(r.title LIKE ? OR r.details LIKE ?)';
            $params[] = '%' . $search . '%';
            $params[] = '%' . $search . '%';
        }

        $where_sql = $where ? ' WHERE ' . implode(' AND ', $where) : '';
        $page = max(1, (int)($_GET['page'] ?? 1));
        $limit = min(100, max(1, (int)($_GET['limit'] ?? 20)));
        $offset = ($page - 1) * $limit;

        $count = $pdo->prepare('SELECT COUNT(*) FROM requests r' . $where_sql);
        $count->execute($params);
        $total = (int)$count->fetchColumn();

        $sql =
            'SELECT r.*, o.name AS office_name, d.full_name AS designer_name
             FROM requests r
             JOIN offices o ON o.id = r.requesting_office_id
             LEFT JOIN users d ON d.id = r.designer_id'
             . $where_sql .
            ' ORDER BY r.created_at DESC
              LIMIT ? OFFSET ?';

        $stmt = $pdo->prepare($sql);
        $index = 1;

        foreach ($params as $value) {
            $stmt->bindValue(
                $index++,
                $value,
                is_int($value) ? PDO::PARAM_INT : PDO::PARAM_STR
            );
        }

        $stmt->bindValue($index++, $limit, PDO::PARAM_INT);
        $stmt->bindValue($index, $offset, PDO::PARAM_INT);
        $stmt->execute();

        json_out([
            'data' => $stmt->fetchAll(),
            'page' => $page,
            'limit' => $limit,
            'total' => $total
        ]);

    case 'POST':
        if ($user['role'] !== 'requesting_office' || empty($user['office_id'])) {
            json_out(['error' => 'Only a requesting office can submit a request'], 403);
        }

        $data = json_in();
        $title = trim((string)($data['title'] ?? ''));
        $details = trim((string)($data['details'] ?? ''));
        $due_date = $data['due_date'] ?? '';

        if (
            $title === '' || mb_strlen($title) > 200 ||
            $details === '' ||
            !request_date_valid($due_date) ||
            $due_date < date('Y-m-d')
        ) {
            json_out([
                'error' => 'Enter a title, details, and a due date that is today or later (YYYY-MM-DD)'
            ], 422);
        }

        $stmt = $pdo->prepare(
            "INSERT INTO requests
                (title, details, due_date, requesting_office_id, status)
             VALUES (?, ?, ?, ?, 'submitted')"
        );
        $stmt->execute([
            $title,
            $details,
            $due_date,
            (int)$user['office_id']
        ]);

        json_out([
            'message' => 'Request created',
            'id' => (int)$pdo->lastInsertId()
        ], 201);

    case 'PUT':
        $id = (int)($_GET['id'] ?? 0);
        if ($id < 1) json_out(['error' => 'Enter a valid request id in ?id='], 422);

        $stmt = $pdo->prepare('SELECT * FROM requests WHERE id = ?');
        $stmt->execute([$id]);
        $request = $stmt->fetch();

        if (!$request) json_out(['error' => 'Request not found'], 404);

        $data = json_in();

        if ($user['role'] === 'designer') {
            if ((int)$request['designer_id'] !== (int)$user['id']) {
                json_out(['error' => 'You can only update requests assigned to you'], 403);
            }

            $changes = array_intersect_key($data, ['status' => true]);

            if (!isset($changes['status'])) {
                json_out(['error' => 'A designer can update only the request status'], 422);
            }

            if (!in_array($changes['status'], ['in_progress', 'ready_for_approval'], true)) {
                json_out(['error' => 'Designer status must be in_progress or ready_for_approval'], 422);
            }
        } elseif ($user['role'] === 'pio_head') {
            $allowed = [
                'title' => true,
                'details' => true,
                'due_date' => true,
                'requesting_office_id' => true,
                'designer_id' => true,
                'status' => true,
                'revision_rounds_allowed' => true,
                'completed_at' => true
            ];
            $changes = array_intersect_key($data, $allowed);

            if (!$changes) json_out(['error' => 'No editable fields were supplied'], 422);

            if (isset($changes['title'])) {
                $changes['title'] = trim((string)$changes['title']);
                if ($changes['title'] === '' || mb_strlen($changes['title']) > 200) {
                    json_out(['error' => 'Title is required (max 200 characters)'], 422);
                }
            }

            if (isset($changes['details'])) {
                $changes['details'] = trim((string)$changes['details']);
                if ($changes['details'] === '') json_out(['error' => 'Details are required'], 422);
            }

            if (isset($changes['due_date']) && !request_date_valid($changes['due_date'])) {
                json_out(['error' => 'due_date must use YYYY-MM-DD'], 422);
            }

            if (isset($changes['requesting_office_id'])) {
                $office_id = (int)$changes['requesting_office_id'];
                $check = $pdo->prepare('SELECT id FROM offices WHERE id = ?');
                $check->execute([$office_id]);
                if (!$check->fetch()) json_out(['error' => 'Office not found'], 422);
                $changes['requesting_office_id'] = $office_id;
            }

            if (array_key_exists('designer_id', $changes)) {
                if ($changes['designer_id'] === null || $changes['designer_id'] === '') {
                    $changes['designer_id'] = null;
                } else {
                    $designer_id = (int)$changes['designer_id'];
                    $check = $pdo->prepare("SELECT id FROM users WHERE id = ? AND role = 'designer'");
                    $check->execute([$designer_id]);
                    if (!$check->fetch()) json_out(['error' => 'Designer not found'], 422);
                    $changes['designer_id'] = $designer_id;

                    if (!isset($changes['status']) && $request['status'] === 'submitted') {
                        $changes['status'] = 'assigned';
                    }
                }
            }

            $statuses = [
                'submitted', 'assigned', 'in_progress', 'revision_requested',
                'ready_for_approval', 'approved', 'completed'
            ];
            if (isset($changes['status']) && !in_array($changes['status'], $statuses, true)) {
                json_out(['error' => 'Invalid request status'], 422);
            }

            if (isset($changes['revision_rounds_allowed'])) {
                $rounds = (int)$changes['revision_rounds_allowed'];
                if ($rounds < 1) json_out(['error' => 'At least one revision round is required'], 422);
                $changes['revision_rounds_allowed'] = $rounds;
            }

            if (array_key_exists('completed_at', $changes) &&
                $changes['completed_at'] !== null &&
                !request_datetime_valid($changes['completed_at'])) {
                json_out(['error' => 'completed_at must use YYYY-MM-DD HH:MM:SS or null'], 422);
            }

            if (($changes['status'] ?? null) === 'completed' &&
                empty($changes['completed_at']) &&
                empty($request['completed_at'])) {
                $changes['completed_at'] = date('Y-m-d H:i:s');
            }

            if (isset($changes['status']) &&
                $changes['status'] !== 'completed' &&
                !array_key_exists('completed_at', $changes) &&
                !empty($request['completed_at'])) {
                $changes['completed_at'] = null;
            }
        } else {
            json_out(['error' => 'You are not allowed to update requests'], 403);
        }

        $columns = [];
        $values = [];
        foreach ($changes as $column => $value) {
            $columns[] = $column . ' = ?';
            $values[] = $value;
        }
        $values[] = $id;

        $update = $pdo->prepare(
            'UPDATE requests SET ' . implode(', ', $columns) . ' WHERE id = ?'
        );
        $update->execute($values);

        json_out(['message' => 'Request updated']);

    case 'DELETE':
        if ($user['role'] !== 'pio_head') {
            json_out(['error' => 'Only the PIO head can delete requests'], 403);
        }

        $id = (int)($_GET['id'] ?? 0);
        if ($id < 1) json_out(['error' => 'Enter a valid request id in ?id='], 422);

        $files = $pdo->prepare('SELECT file_path FROM design_files WHERE request_id = ?');
        $files->execute([$id]);
        $file_paths = $files->fetchAll(PDO::FETCH_COLUMN);

        $delete = $pdo->prepare('DELETE FROM requests WHERE id = ?');
        $delete->execute([$id]);

        if ($delete->rowCount() === 0) json_out(['error' => 'Request not found'], 404);

        foreach ($file_paths as $file_path) {
            remove_design_upload((string)$file_path);
        }

        json_out(['message' => 'Request deleted']);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}