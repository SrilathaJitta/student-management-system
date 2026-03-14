-- This file creates your database and tables
-- Run this once to set up MySQL

CREATE DATABASE IF NOT EXISTS myproject;

USE myproject;

-- Students table
CREATE TABLE IF NOT EXISTS students (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  email      VARCHAR(100) NOT NULL,
  course     VARCHAR(100) NOT NULL,
  mark       INT          NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add some sample data so you can see it working
INSERT INTO students (name, email, course, mark) VALUES
  ('Rahul Sharma',  'rahul@email.com',  'Computer Science', 85),
  ('Priya Singh',   'priya@email.com',  'Mathematics',       90),
  ('Arjun Reddy',   'arjun@email.com',  'Physics',           78),
  ('Sneha Patel',   'sneha@email.com',  'Computer Science',  92),
  ('Kiran Kumar',   'kiran@email.com',  'Mathematics',       88);