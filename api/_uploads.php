<?php
require_once __DIR__ . '/_db.php';

function save_design_upload(): string
{
    if (!isset($_FILES['file']) || !is_array($_FILES['file'])) {
        json_out(['error' => 'Attach a file using the form-data field named file'], 422);
    }

    $file = $_FILES['file'];

    if ($file['error'] !== UPLOAD_ERR_OK) {
        json_out(['error' => 'Upload failed or exceeded the PHP upload limit'], 422);
    }

    if ($file['size'] < 1 || $file['size'] > 10 * 1024 * 1024) {
        json_out(['error' => 'File must be no larger than 10 MB'], 422);
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($file['tmp_name']);

    $types = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'application/pdf' => 'pdf'
    ];

    if (!isset($types[$mime])) {
        json_out(['error' => 'Only JPG, PNG, and PDF files are allowed'], 422);
    }

    $directory = dirname(__DIR__) . '/uploads/designs';

    if (!is_dir($directory) && !mkdir($directory, 0775, true)) {
        json_out(['error' => 'Could not create the uploads folder'], 500);
    }

    $filename = bin2hex(random_bytes(16)) . '.' . $types[$mime];
    $destination = $directory . DIRECTORY_SEPARATOR . $filename;

    if (!move_uploaded_file($file['tmp_name'], $destination)) {
        json_out(['error' => 'Could not save the uploaded file'], 500);
    }

    return 'uploads/designs/' . $filename;
}

function remove_design_upload(string $relative_path): void
{
    $prefix = 'uploads/designs/';

    if (!str_starts_with($relative_path, $prefix)) return;

    $filename = basename(substr($relative_path, strlen($prefix)));
    if ($filename === '') return;

    $path = dirname(__DIR__) . '/uploads/designs/' . $filename;

    if (is_file($path)) {
        @unlink($path);
    }
}