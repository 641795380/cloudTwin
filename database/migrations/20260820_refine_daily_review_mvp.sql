-- Refine empty daily-review tables to match the six dimensions currently
-- emitted by CloudTwin's per-challenge evaluation. Apply only while both
-- daily-review tables contain no production rows.
SET NAMES utf8mb4 COLLATE utf8mb4_0900_ai_ci;
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS daily_review_dimension_scores;
DROP TABLE IF EXISTS daily_learning_reviews;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE daily_learning_reviews (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id VARCHAR(100) NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  review_date DATE NOT NULL,
  previous_review_id BIGINT UNSIGNED NULL,
  overall_score DECIMAL(5,2) NOT NULL,
  previous_overall_score DECIMAL(5,2) NULL,
  score_change DECIMAL(6,2) NULL,
  language_score DECIMAL(5,2) NULL,
  job_score DECIMAL(5,2) NULL,
  sessions_count INT UNSIGNED NOT NULL DEFAULT 0,
  modules_count INT UNSIGNED NOT NULL DEFAULT 0,
  practice_seconds INT UNSIGNED NOT NULL DEFAULT 0,
  summary TEXT NOT NULL,
  progress_summary TEXT NULL,
  strengths JSON NULL,
  weaknesses JSON NULL,
  recommendations JSON NULL,
  next_learning_focus JSON NULL,
  status ENUM('GENERATING','COMPLETED','FAILED') NOT NULL DEFAULT 'GENERATING',
  agent_version VARCHAR(100) NULL,
  source_data_hash CHAR(64) NULL,
  raw_agent_response JSON NULL,
  generation_error TEXT NULL,
  generated_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uk_daily_reviews_public_id (public_id),
  UNIQUE KEY uk_daily_reviews_user_date (user_id, review_date),
  KEY idx_daily_reviews_user_date (user_id, review_date DESC),
  KEY idx_daily_reviews_status_date (status, review_date),
  CONSTRAINT chk_daily_reviews_overall CHECK (overall_score BETWEEN 0 AND 100),
  CONSTRAINT chk_daily_reviews_previous_overall CHECK (previous_overall_score IS NULL OR previous_overall_score BETWEEN 0 AND 100),
  CONSTRAINT chk_daily_reviews_language CHECK (language_score IS NULL OR language_score BETWEEN 0 AND 100),
  CONSTRAINT chk_daily_reviews_job CHECK (job_score IS NULL OR job_score BETWEEN 0 AND 100),
  CONSTRAINT fk_daily_reviews_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_daily_reviews_previous FOREIGN KEY (previous_review_id) REFERENCES daily_learning_reviews(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE daily_review_dimension_scores (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  review_id BIGINT UNSIGNED NOT NULL,
  dimension_category ENUM('job','language') NOT NULL,
  dimension_code VARCHAR(100) NOT NULL,
  dimension_name VARCHAR(150) NOT NULL,
  score DECIMAL(5,2) NOT NULL,
  previous_score DECIMAL(5,2) NULL,
  score_change DECIMAL(6,2) NULL,
  sample_count INT UNSIGNED NOT NULL DEFAULT 0,
  is_weak BOOLEAN NOT NULL DEFAULT FALSE,
  analysis TEXT NULL,
  evidence_json JSON NULL,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uk_daily_review_dimension (review_id, dimension_code),
  KEY idx_daily_dimensions_code (dimension_code, review_id),
  KEY idx_daily_dimensions_weak (review_id, is_weak, sort_order),
  CONSTRAINT chk_daily_dimensions_score CHECK (score BETWEEN 0 AND 100),
  CONSTRAINT chk_daily_dimensions_previous_score CHECK (previous_score IS NULL OR previous_score BETWEEN 0 AND 100),
  CONSTRAINT fk_daily_dimensions_review FOREIGN KEY (review_id) REFERENCES daily_learning_reviews(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
