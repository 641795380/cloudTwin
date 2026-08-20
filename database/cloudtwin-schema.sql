-- CloudTwin RDS MySQL 8.0 schema.
-- WARNING: this migration removes the legacy ai-peilian demo tables.
SET NAMES utf8mb4 COLLATE utf8mb4_0900_ai_ci;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS report_feedback_items;
DROP TABLE IF EXISTS report_dimensions;
DROP TABLE IF EXISTS learning_reports;
DROP TABLE IF EXISTS chat_messages;
DROP TABLE IF EXISTS training_sessions;
DROP TABLE IF EXISTS role_training_goals;
DROP TABLE IF EXISTS ai_roles;
DROP TABLE IF EXISTS training_scenarios;
DROP TABLE IF EXISTS users;

DROP TABLE IF EXISTS user_store_snapshots;
DROP TABLE IF EXISTS daily_review_dimension_scores;
DROP TABLE IF EXISTS daily_learning_reviews;
DROP TABLE IF EXISTS training_plan_notices;
DROP TABLE IF EXISTS evaluation_better_expressions;
DROP TABLE IF EXISTS evaluation_feedback_items;
DROP TABLE IF EXISTS evaluations;
DROP TABLE IF EXISTS conversation_turns;
DROP TABLE IF EXISTS training_sessions;
DROP TABLE IF EXISTS module_key_points;
DROP TABLE IF EXISTS module_learning_objectives;
DROP TABLE IF EXISTS training_modules;
DROP TABLE IF EXISTS mission_topics;
DROP TABLE IF EXISTS mission_products;
DROP TABLE IF EXISTS missions;
DROP TABLE IF EXISTS profile_capabilities;
DROP TABLE IF EXISTS employee_profiles;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS organizations;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE organizations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id VARCHAR(100) NOT NULL,
  name VARCHAR(255) NOT NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id), UNIQUE KEY uk_organizations_public_id (public_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id VARCHAR(100) NOT NULL,
  organization_id BIGINT UNSIGNED NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  client_key_hash CHAR(64) NOT NULL,
  status ENUM('active','disabled') NOT NULL DEFAULT 'active',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id), UNIQUE KEY uk_users_public_id (public_id),
  KEY idx_users_organization (organization_id),
  CONSTRAINT fk_users_organization FOREIGN KEY (organization_id) REFERENCES organizations(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE employee_profiles (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  role_name VARCHAR(150) NOT NULL,
  department VARCHAR(150) NULL,
  english_baseline VARCHAR(100) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id), UNIQUE KEY uk_employee_profiles_user (user_id),
  CONSTRAINT fk_employee_profiles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE profile_capabilities (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  profile_id BIGINT UNSIGNED NOT NULL,
  capability_type ENUM('strength','weakness') NOT NULL,
  content VARCHAR(255) NOT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id), UNIQUE KEY uk_profile_capability (profile_id, capability_type, sort_order),
  CONSTRAINT fk_profile_capabilities_profile FOREIGN KEY (profile_id) REFERENCES employee_profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE missions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id VARCHAR(100) NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(255) NOT NULL,
  deadline DATE NULL,
  user_role VARCHAR(150) NOT NULL,
  meeting_type VARCHAR(150) NOT NULL,
  customer_company VARCHAR(255) NULL,
  customer_region VARCHAR(150) NULL,
  customer_industry VARCHAR(150) NULL,
  customer_role VARCHAR(150) NULL,
  raw_requirement TEXT NOT NULL,
  status ENUM('active','completed') NOT NULL,
  progress TINYINT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  PRIMARY KEY (id), UNIQUE KEY uk_missions_public_id (public_id),
  KEY idx_missions_user_updated (user_id, updated_at DESC),
  CONSTRAINT chk_missions_progress CHECK (progress BETWEEN 0 AND 100),
  CONSTRAINT fk_missions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE mission_products (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, mission_id BIGINT UNSIGNED NOT NULL,
  value VARCHAR(255) NOT NULL, sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id), UNIQUE KEY uk_mission_products_order (mission_id, sort_order),
  CONSTRAINT fk_mission_products_mission FOREIGN KEY (mission_id) REFERENCES missions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE mission_topics (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, mission_id BIGINT UNSIGNED NOT NULL,
  value VARCHAR(255) NOT NULL, sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id), UNIQUE KEY uk_mission_topics_order (mission_id, sort_order),
  CONSTRAINT fk_mission_topics_mission FOREIGN KEY (mission_id) REFERENCES missions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE training_modules (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id VARCHAR(100) NOT NULL, mission_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(255) NOT NULL, description TEXT NOT NULL,
  estimated_minutes SMALLINT UNSIGNED NOT NULL,
  status ENUM('locked','available','learning','passed','review') NOT NULL,
  priority ENUM('normal','recommended','high') NOT NULL,
  module_order SMALLINT UNSIGNED NOT NULL,
  kind ENUM('standard','full-simulation') NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id), UNIQUE KEY uk_training_modules_public_id (public_id),
  UNIQUE KEY uk_training_modules_order (mission_id, module_order),
  CONSTRAINT fk_training_modules_mission FOREIGN KEY (mission_id) REFERENCES missions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE module_learning_objectives (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, module_id BIGINT UNSIGNED NOT NULL,
  content TEXT NOT NULL, sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id), UNIQUE KEY uk_module_objectives_order (module_id, sort_order),
  CONSTRAINT fk_module_objectives_module FOREIGN KEY (module_id) REFERENCES training_modules(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE module_key_points (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, module_id BIGINT UNSIGNED NOT NULL,
  content TEXT NOT NULL, sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id), UNIQUE KEY uk_module_key_points_order (module_id, sort_order),
  CONSTRAINT fk_module_key_points_module FOREIGN KEY (module_id) REFERENCES training_modules(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE training_sessions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id VARCHAR(100) NOT NULL, user_id BIGINT UNSIGNED NOT NULL,
  mission_id BIGINT UNSIGNED NOT NULL, module_id BIGINT UNSIGNED NOT NULL,
  started_at DATETIME(3) NOT NULL, completed_at DATETIME(3) NULL,
  overall_score TINYINT UNSIGNED NULL,
  result_status ENUM('PASSED','REVIEW_RECOMMENDED','NEEDS_IMPROVEMENT') NULL,
  evaluation_status ENUM('PENDING','COMPLETED','FAILED') NOT NULL,
  evaluation_error TEXT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id), UNIQUE KEY uk_training_sessions_public_id (public_id),
  KEY idx_training_sessions_user_started (user_id, started_at DESC),
  KEY idx_training_sessions_mission_module (mission_id, module_id, started_at DESC),
  CONSTRAINT chk_training_sessions_score CHECK (overall_score IS NULL OR overall_score BETWEEN 0 AND 100),
  CONSTRAINT fk_training_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_training_sessions_mission FOREIGN KEY (mission_id) REFERENCES missions(id) ON DELETE CASCADE,
  CONSTRAINT fk_training_sessions_module FOREIGN KEY (module_id) REFERENCES training_modules(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE conversation_turns (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, session_id BIGINT UNSIGNED NOT NULL,
  sequence_no INT UNSIGNED NOT NULL, speaker_role ENUM('customer','user') NOT NULL,
  text_content MEDIUMTEXT NOT NULL, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id), UNIQUE KEY uk_conversation_turns_sequence (session_id, sequence_no),
  CONSTRAINT fk_conversation_turns_session FOREIGN KEY (session_id) REFERENCES training_sessions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE evaluations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, session_id BIGINT UNSIGNED NOT NULL,
  previous_evaluation_id BIGINT UNSIGNED NULL,
  overall_score TINYINT UNSIGNED NOT NULL,
  previous_overall_score TINYINT UNSIGNED NULL, score_change DECIMAL(6,2) NULL,
  task_completion TINYINT UNSIGNED NOT NULL, professional_accuracy TINYINT UNSIGNED NOT NULL,
  customer_handling TINYINT UNSIGNED NOT NULL, professional_vocabulary TINYINT UNSIGNED NOT NULL,
  fluency TINYINT UNSIGNED NOT NULL, grammar TINYINT UNSIGNED NOT NULL,
  summary TEXT NOT NULL, progress_summary TEXT NULL, next_training_focus JSON NULL,
  agent_version VARCHAR(100) NULL, source_data_hash CHAR(64) NULL, raw_response JSON NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id), UNIQUE KEY uk_evaluations_session (session_id),
  KEY idx_evaluations_previous (previous_evaluation_id),
  CONSTRAINT chk_evaluations_previous_score CHECK (previous_overall_score IS NULL OR previous_overall_score BETWEEN 0 AND 100),
  CONSTRAINT fk_evaluations_session FOREIGN KEY (session_id) REFERENCES training_sessions(id) ON DELETE CASCADE,
  CONSTRAINT fk_evaluations_previous FOREIGN KEY (previous_evaluation_id) REFERENCES evaluations(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE evaluation_feedback_items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, evaluation_id BIGINT UNSIGNED NOT NULL,
  item_type ENUM('strength','improvement','missed_key_point') NOT NULL,
  content TEXT NOT NULL, sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id), UNIQUE KEY uk_evaluation_feedback_order (evaluation_id, item_type, sort_order),
  CONSTRAINT fk_evaluation_feedback_evaluation FOREIGN KEY (evaluation_id) REFERENCES evaluations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE evaluation_better_expressions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, evaluation_id BIGINT UNSIGNED NOT NULL,
  original_text TEXT NOT NULL, improved_text TEXT NOT NULL, explanation TEXT NOT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id), UNIQUE KEY uk_better_expressions_order (evaluation_id, sort_order),
  CONSTRAINT fk_better_expressions_evaluation FOREIGN KEY (evaluation_id) REFERENCES evaluations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE training_plan_notices (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, mission_id BIGINT UNSIGNED NOT NULL,
  message TEXT NOT NULL, created_at DATETIME(3) NOT NULL,
  PRIMARY KEY (id), KEY idx_training_plan_notices_mission (mission_id, created_at DESC),
  CONSTRAINT fk_training_plan_notices_mission FOREIGN KEY (mission_id) REFERENCES missions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Canonical serialized store for fast hydration; normalized tables remain queryable facts.
CREATE TABLE user_store_snapshots (
  user_id BIGINT UNSIGNED NOT NULL, store_version SMALLINT UNSIGNED NOT NULL,
  store_json JSON NOT NULL, content_hash CHAR(64) NOT NULL,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id),
  CONSTRAINT fk_user_store_snapshots_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- One generated review per user and learning day. A learning day is a day with
-- at least one training session; previous_review_id points to the most recent
-- completed learning-day review, not necessarily the previous calendar day.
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

-- Daily aggregate of the six dimensions already generated by each completed
-- challenge evaluation. The daily-review agent explains these server-computed
-- values; it does not recalculate them from the conversation transcript.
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
