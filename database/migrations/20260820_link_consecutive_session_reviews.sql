-- Link every per-session review to the user's previous completed review.
SET NAMES utf8mb4 COLLATE utf8mb4_0900_ai_ci;

ALTER TABLE evaluations
  ADD COLUMN previous_evaluation_id BIGINT UNSIGNED NULL AFTER session_id,
  ADD COLUMN previous_overall_score TINYINT UNSIGNED NULL AFTER overall_score,
  ADD COLUMN score_change DECIMAL(6,2) NULL AFTER previous_overall_score,
  ADD COLUMN progress_summary TEXT NULL AFTER summary,
  ADD COLUMN next_training_focus JSON NULL AFTER progress_summary,
  ADD COLUMN agent_version VARCHAR(100) NULL AFTER next_training_focus,
  ADD COLUMN source_data_hash CHAR(64) NULL AFTER agent_version,
  ADD KEY idx_evaluations_previous (previous_evaluation_id),
  ADD CONSTRAINT chk_evaluations_previous_score CHECK (previous_overall_score IS NULL OR previous_overall_score BETWEEN 0 AND 100),
  ADD CONSTRAINT fk_evaluations_previous FOREIGN KEY (previous_evaluation_id) REFERENCES evaluations(id) ON DELETE SET NULL;
