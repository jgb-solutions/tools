DROP INDEX `site_checks_domain_idx`;--> statement-breakpoint
CREATE INDEX `site_checks_domain_checked_idx` ON `site_checks` (`domain`,`checked_at`);