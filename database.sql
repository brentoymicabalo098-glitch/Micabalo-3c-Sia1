-- The server chooses the database. Do not add CREATE DATABASE or USE.
-- This file rebuilds the sample tables when it is imported.

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS revision_approvals;
DROP TABLE IF EXISTS revisions;
DROP TABLE IF EXISTS design_files;
DROP TABLE IF EXISTS requests;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS offices;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE offices (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(200) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('requesting_office', 'designer', 'pio_head') NOT NULL,
  office_id INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_office
    FOREIGN KEY (office_id) REFERENCES offices(id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE requests (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  details TEXT NOT NULL,
  due_date DATE NOT NULL,
  requesting_office_id INT UNSIGNED NOT NULL,
  designer_id INT UNSIGNED NULL,
  status ENUM(
    'submitted',
    'assigned',
    'in_progress',
    'revision_requested',
    'ready_for_approval',
    'approved',
    'completed'
  ) NOT NULL DEFAULT 'submitted',
  revision_rounds_allowed INT UNSIGNED NOT NULL DEFAULT 2,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL DEFAULT NULL,
  CONSTRAINT fk_requests_office
    FOREIGN KEY (requesting_office_id) REFERENCES offices(id),
  CONSTRAINT fk_requests_designer
    FOREIGN KEY (designer_id) REFERENCES users(id)
    ON DELETE SET NULL,
  INDEX idx_requests_office (requesting_office_id),
  INDEX idx_requests_designer (designer_id),
  INDEX idx_requests_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE design_files (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  request_id INT UNSIGNED NOT NULL,
  version_number INT UNSIGNED NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  uploaded_by INT UNSIGNED NOT NULL,
  uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_file_version (request_id, version_number),
  CONSTRAINT fk_files_request
    FOREIGN KEY (request_id) REFERENCES requests(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_files_uploader
    FOREIGN KEY (uploaded_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE revisions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  request_id INT UNSIGNED NOT NULL,
  round_number INT UNSIGNED NOT NULL,
  feedback TEXT NOT NULL,
  requested_by INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_revision_round (request_id, round_number),
  CONSTRAINT fk_revisions_request
    FOREIGN KEY (request_id) REFERENCES requests(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_revisions_user
    FOREIGN KEY (requested_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE revision_approvals (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  request_id INT UNSIGNED NOT NULL,
  approved_by INT UNSIGNED NOT NULL,
  extra_rounds INT UNSIGNED NOT NULL DEFAULT 1,
  approved_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_approvals_request
    FOREIGN KEY (request_id) REFERENCES requests(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_approvals_user
    FOREIGN KEY (approved_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Sample offices
INSERT INTO offices (id, name) VALUES
  (1, 'Planning Office'),
  (2, 'Health Office');

-- Sample users contain bcrypt password hashes. The shared sample password is documented in frontend/README-SETUP.md.
INSERT INTO users (id, full_name, email, password_hash, role, office_id) VALUES
  (1, 'Planning Office User', 'planning@example.test', '$2y$10$n/ejhhGwZM8P35hjwDTwTuHaMo25q1dzkccUBL.0lFPQ3o.71zT/W', 'requesting_office', 1),
  (2, 'Sample Designer', 'designer@example.test', '$2y$10$n/ejhhGwZM8P35hjwDTwTuHaMo25q1dzkccUBL.0lFPQ3o.71zT/W', 'designer', NULL),
  (3, 'PIO Head', 'pio@example.test', '$2y$10$n/ejhhGwZM8P35hjwDTwTuHaMo25q1dzkccUBL.0lFPQ3o.71zT/W', 'pio_head', NULL),
  (4, 'Health Office User', 'health@example.test', '$2y$10$n/ejhhGwZM8P35hjwDTwTuHaMo25q1dzkccUBL.0lFPQ3o.71zT/W', 'requesting_office', 2);

-- Request 1 has room for another revision.
-- Request 2 already used both allowed rounds.
-- Request 3 is unassigned, so you can test PIO assignment.
-- Request 4 is complete, so you can test the turnaround report.
INSERT INTO requests
  (id, title, details, due_date, requesting_office_id, designer_id,
   status, revision_rounds_allowed, created_at, completed_at)
VALUES
  (1, 'Planning Week Poster', 'Poster for the planning event', '2026-12-01',
   1, 2, 'in_progress', 2, '2026-11-20 09:00:00', NULL),
  (2, 'Health Campaign Card', 'Social media card for a health campaign', '2026-12-02',
   2, 2, 'revision_requested', 2, '2026-11-18 09:00:00', NULL),
  (3, 'Community Notice', 'Notice for a community event', '2026-12-03',
   1, NULL, 'submitted', 2, '2026-11-21 09:00:00', NULL),
  (4, 'Safety Poster', 'Completed safety poster', '2026-11-15',
   2, 2, 'completed', 2, '2026-11-10 09:00:00', '2026-11-12 09:00:00');

INSERT INTO revisions
  (request_id, round_number, feedback, requested_by)
VALUES
  (1, 1, 'Please make the date larger.', 1),
  (2, 1, 'Please update the event title.', 4),
  (2, 2, 'Please change the background color.', 4);