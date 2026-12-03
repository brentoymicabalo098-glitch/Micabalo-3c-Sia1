<?php
require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_auth.php';

// This notes.php file came from the IT304 starter template. DisenyoDesk does
// not use a notes table, so keep this route closed rather than expose a broken,
// unprotected example endpoint.
require_role('requesting_office', 'designer', 'pio_head');

json_out([
    'error' => 'The starter notes endpoint is disabled. Use requests.php, design_files.php, or revisions.php.'
], 410);