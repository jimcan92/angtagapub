CREATE TABLE `category` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(64) NOT NULL,
	`name` varchar(100) NOT NULL,
	`name_english` varchar(100),
	`description` varchar(255),
	`sort_order` int NOT NULL DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `category_id` PRIMARY KEY(`id`),
	CONSTRAINT `category_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `comment` (
	`id` int AUTO_INCREMENT NOT NULL,
	`post_id` int NOT NULL,
	`author_id` varchar(36) NOT NULL,
	`body` text NOT NULL,
	`comment_status` enum('approved','hidden') NOT NULL DEFAULT 'approved',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `comment_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `editorial_member` (
	`user_id` varchar(36) NOT NULL,
	`role` enum('editor','writer') NOT NULL DEFAULT 'writer',
	`display_name` varchar(191),
	`bio` varchar(500),
	`joined_at` timestamp NOT NULL DEFAULT (now()),
	`invited_by` varchar(36),
	CONSTRAINT `editorial_member_user_id` PRIMARY KEY(`user_id`)
);
--> statement-breakpoint
CREATE TABLE `post` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(191) NOT NULL,
	`title` varchar(255) NOT NULL,
	`subtitle` varchar(255),
	`excerpt` varchar(500),
	`body_md` text NOT NULL,
	`cover_image_url` varchar(500),
	`category_id` int NOT NULL,
	`author_id` varchar(36) NOT NULL,
	`status` enum('draft','pending','published','archived') NOT NULL DEFAULT 'draft',
	`is_featured` boolean NOT NULL DEFAULT false,
	`featured_rank` int,
	`published_at` timestamp,
	`view_count` int NOT NULL DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `post_id` PRIMARY KEY(`id`),
	CONSTRAINT `post_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `reaction` (
	`id` int AUTO_INCREMENT NOT NULL,
	`post_id` int NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`kind` enum('like','love','fire','insightful') NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `reaction_id` PRIMARY KEY(`id`),
	CONSTRAINT `reaction_unique` UNIQUE(`post_id`,`user_id`,`kind`)
);
--> statement-breakpoint
ALTER TABLE `comment` ADD CONSTRAINT `comment_post_id_post_id_fk` FOREIGN KEY (`post_id`) REFERENCES `post`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `post` ADD CONSTRAINT `post_category_id_category_id_fk` FOREIGN KEY (`category_id`) REFERENCES `category`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `reaction` ADD CONSTRAINT `reaction_post_id_post_id_fk` FOREIGN KEY (`post_id`) REFERENCES `post`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `comment_post_idx` ON `comment` (`post_id`);--> statement-breakpoint
CREATE INDEX `post_status_idx` ON `post` (`status`);--> statement-breakpoint
CREATE INDEX `post_category_status_idx` ON `post` (`category_id`,`status`);--> statement-breakpoint
CREATE INDEX `post_published_at_idx` ON `post` (`published_at`);--> statement-breakpoint
CREATE INDEX `reaction_post_idx` ON `reaction` (`post_id`);