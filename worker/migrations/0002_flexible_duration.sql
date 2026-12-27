-- Flexible access duration in minutes (10 min, 15 min, hours, days...).
ALTER TABLE licenses ADD COLUMN duration_minutes INTEGER NOT NULL DEFAULT 43200;
ALTER TABLE renewals ADD COLUMN duration_minutes INTEGER NOT NULL DEFAULT 1440;
UPDATE licenses SET duration_minutes = duration_days * 1440 WHERE duration_days > 0;
UPDATE renewals SET duration_minutes = days * 1440 WHERE days > 0;
