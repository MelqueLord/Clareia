CREATE TABLE `funnel_events` (
	`id` text PRIMARY KEY NOT NULL,
	`event_name` text NOT NULL,
	`user_id` text,
	`anonymous_id` text,
	`dedupe_key` text NOT NULL,
	`space` text,
	`value_cents` integer,
	`currency` text DEFAULT 'BRL' NOT NULL,
	`utm_source` text,
	`utm_medium` text,
	`utm_campaign` text,
	`utm_content` text,
	`utm_term` text,
	`fbclid` text,
	`landing_path` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `funnel_events_dedupe_key_unique` ON `funnel_events` (`dedupe_key`);--> statement-breakpoint
CREATE INDEX `funnel_events_event_created_idx` ON `funnel_events` (`event_name`,`created_at`);--> statement-breakpoint
CREATE INDEX `funnel_events_user_created_idx` ON `funnel_events` (`user_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `funnel_events_campaign_idx` ON `funnel_events` (`utm_campaign`);