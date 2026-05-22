CREATE TABLE `media` (
	`id` int AUTO_INCREMENT NOT NULL,
	`url` varchar(500) NOT NULL,
	`filename` varchar(255) NOT NULL,
	`mime_type` varchar(100) NOT NULL,
	`size_bytes` int NOT NULL,
	`width` int,
	`height` int,
	`uploaded_by` varchar(36) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `media_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `page` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(128) NOT NULL,
	`title` varchar(255) NOT NULL,
	`body_md` text NOT NULL,
	`page_status` enum('draft','published') NOT NULL DEFAULT 'draft',
	`updated_by` varchar(36),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `page_id` PRIMARY KEY(`id`),
	CONSTRAINT `page_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `site_setting` (
	`key` varchar(64) NOT NULL,
	`value` varchar(500) NOT NULL,
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `site_setting_key` PRIMARY KEY(`key`)
);
--> statement-breakpoint
CREATE TABLE `tip` (
	`id` int AUTO_INCREMENT NOT NULL,
	`body` text NOT NULL,
	`contact_name` varchar(191),
	`contact_email` varchar(191),
	`is_anonymous` boolean NOT NULL DEFAULT false,
	`tip_status` enum('new','reviewing','archived') NOT NULL DEFAULT 'new',
	`handled_by` varchar(36),
	`handled_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `tip_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `tip_status_idx` ON `tip` (`tip_status`);