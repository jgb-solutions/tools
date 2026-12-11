CREATE TABLE `push_devices` (
	`id` text PRIMARY KEY NOT NULL,
	`token` text NOT NULL,
	`locale` text NOT NULL,
	`platform` text NOT NULL,
	`created_at` integer NOT NULL,
	`seen_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `push_devices_seen_idx` ON `push_devices` (`seen_at`);--> statement-breakpoint
CREATE TABLE `push_rounds` (
	`announcement_id` text PRIMARY KEY NOT NULL,
	`sent_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `push_rounds_sent_idx` ON `push_rounds` (`sent_at`);--> statement-breakpoint
CREATE TABLE `push_tickets` (
	`id` text PRIMARY KEY NOT NULL,
	`device_id` text NOT NULL,
	`sent_at` integer NOT NULL,
	FOREIGN KEY (`device_id`) REFERENCES `push_devices`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `push_tickets_sent_idx` ON `push_tickets` (`sent_at`);--> statement-breakpoint
CREATE INDEX `push_tickets_device_idx` ON `push_tickets` (`device_id`);