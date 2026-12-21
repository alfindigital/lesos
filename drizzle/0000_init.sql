CREATE TABLE `invoices` (
	`id` text PRIMARY KEY NOT NULL,
	`student_id` text NOT NULL,
	`tutor_id` text NOT NULL,
	`amount` integer NOT NULL,
	`sessions_added` integer DEFAULT 8 NOT NULL,
	`status` text DEFAULT 'unpaid' NOT NULL,
	`paid_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tutor_id`) REFERENCES `tutors`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_invoices_tutor_status` ON `invoices` (`tutor_id`,`status`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`student_id` text NOT NULL,
	`tutor_id` text NOT NULL,
	`session_date` text NOT NULL,
	`topics_covered` text NOT NULL,
	`understanding_level` text DEFAULT 'good' NOT NULL,
	`notes` text,
	`photo_url` text,
	`share_token` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tutor_id`) REFERENCES `tutors`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sessions_share_token_unique` ON `sessions` (`share_token`);--> statement-breakpoint
CREATE INDEX `idx_sessions_student` ON `sessions` (`student_id`);--> statement-breakpoint
CREATE INDEX `idx_sessions_token` ON `sessions` (`share_token`);--> statement-breakpoint
CREATE TABLE `students` (
	`id` text PRIMARY KEY NOT NULL,
	`tutor_id` text NOT NULL,
	`name` text NOT NULL,
	`grade` text NOT NULL,
	`subject` text NOT NULL,
	`parent_name` text NOT NULL,
	`parent_phone` text NOT NULL,
	`package_sessions` integer DEFAULT 8 NOT NULL,
	`remaining_sessions` integer DEFAULT 8 NOT NULL,
	`package_price` integer NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`tutor_id`) REFERENCES `tutors`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_students_tutor` ON `students` (`tutor_id`);--> statement-breakpoint
CREATE TABLE `tutors` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`phone` text NOT NULL,
	`pin` text NOT NULL,
	`bank_info` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tutors_phone_unique` ON `tutors` (`phone`);--> statement-breakpoint
CREATE TABLE `uploads` (
	`name` text PRIMARY KEY NOT NULL,
	`content_type` text NOT NULL,
	`data` blob NOT NULL,
	`created_at` integer NOT NULL
);
