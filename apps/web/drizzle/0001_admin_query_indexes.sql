DROP INDEX `site_checks_checked_idx`;--> statement-breakpoint
CREATE INDEX `site_checks_checked_domain_idx` ON `site_checks` (`checked_at`,`domain`);--> statement-breakpoint
CREATE INDEX `site_checks_country_checked_idx` ON `site_checks` (`country`,`checked_at`);--> statement-breakpoint
CREATE INDEX `devices_last_seen_idx` ON `devices` (`last_seen_at`);--> statement-breakpoint
CREATE INDEX `domain_stats_checks_idx` ON `domain_stats` (`checks`);--> statement-breakpoint
CREATE INDEX `domain_stats_last_down_idx` ON `domain_stats` (`last_down_at`);