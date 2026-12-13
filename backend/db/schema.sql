-- Seatr Ticket Booking System — Idempotent MySQL 8.0.16+ Schema
-- Run against BOTH `ticketbooking` (dev/prod) and `ticketbooking_test` (integration tests).

CREATE DATABASE IF NOT EXISTS ticketbooking CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS ticketbooking_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- =====================================================================
-- 1. Production / Development Database: ticketbooking
-- =====================================================================
USE ticketbooking;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('USER', 'ADMIN') NOT NULL DEFAULT 'USER',
  created_at DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  event_code VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  venue VARCHAR(200) NOT NULL,
  category ENUM('CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE') NOT NULL,
  event_date_time DATETIME NOT NULL,
  ticket_price DECIMAL(10, 2) NOT NULL CHECK (ticket_price >= 0),
  seats_available INT NOT NULL CHECK (seats_available >= 0),
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  INDEX idx_events_date_id (event_date_time, id),
  INDEX idx_events_category (category)
);

CREATE TABLE IF NOT EXISTS bookings (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  event_id BIGINT NOT NULL,
  tickets INT NOT NULL CHECK (tickets >= 1),
  total_price DECIMAL(10, 2) NOT NULL CHECK (total_price >= 0),
  booked_at DATETIME NOT NULL,
  status ENUM('CONFIRMED', 'CANCELLED') NOT NULL,
  cancelled_at DATETIME NULL,
  CONSTRAINT fk_bookings_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_bookings_event FOREIGN KEY (event_id) REFERENCES events (id),
  INDEX idx_bookings_user_booked (user_id, booked_at, id)
);

CREATE TABLE IF NOT EXISTS payments (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT NOT NULL UNIQUE,
  amount DECIMAL(10, 2) NOT NULL CHECK (amount >= 0),
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  method ENUM('CARD', 'UPI') NOT NULL,
  status ENUM('SUCCESS', 'REFUNDED') NOT NULL,
  transaction_ref VARCHAR(40) NOT NULL UNIQUE,
  created_at DATETIME NOT NULL,
  refunded_at DATETIME NULL,
  CONSTRAINT fk_payments_booking FOREIGN KEY (booking_id) REFERENCES bookings (id)
);

-- Template for creating an initial ADMIN user (generate hash via PasswordHashGenerator):
-- INSERT INTO users (name, email, password_hash, role, created_at)
-- VALUES ('Admin', 'admin@seatr.local', '<PASTE_BCRYPT_HASH_HERE>', 'ADMIN', UTC_TIMESTAMP());

-- =====================================================================
-- 2. Test Database: ticketbooking_test (wiped before integration tests)
-- =====================================================================
USE ticketbooking_test;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('USER', 'ADMIN') NOT NULL DEFAULT 'USER',
  created_at DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  event_code VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  venue VARCHAR(200) NOT NULL,
  category ENUM('CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE') NOT NULL,
  event_date_time DATETIME NOT NULL,
  ticket_price DECIMAL(10, 2) NOT NULL CHECK (ticket_price >= 0),
  seats_available INT NOT NULL CHECK (seats_available >= 0),
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  INDEX idx_events_date_id (event_date_time, id),
  INDEX idx_events_category (category)
);

CREATE TABLE IF NOT EXISTS bookings (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  event_id BIGINT NOT NULL,
  tickets INT NOT NULL CHECK (tickets >= 1),
  total_price DECIMAL(10, 2) NOT NULL CHECK (total_price >= 0),
  booked_at DATETIME NOT NULL,
  status ENUM('CONFIRMED', 'CANCELLED') NOT NULL,
  cancelled_at DATETIME NULL,
  CONSTRAINT fk_bookings_user_test FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_bookings_event_test FOREIGN KEY (event_id) REFERENCES events (id),
  INDEX idx_bookings_user_booked_test (user_id, booked_at, id)
);

CREATE TABLE IF NOT EXISTS payments (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT NOT NULL UNIQUE,
  amount DECIMAL(10, 2) NOT NULL CHECK (amount >= 0),
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  method ENUM('CARD', 'UPI') NOT NULL,
  status ENUM('SUCCESS', 'REFUNDED') NOT NULL,
  transaction_ref VARCHAR(40) NOT NULL UNIQUE,
  created_at DATETIME NOT NULL,
  refunded_at DATETIME NULL,
  CONSTRAINT fk_payments_booking_test FOREIGN KEY (booking_id) REFERENCES bookings (id)
);
