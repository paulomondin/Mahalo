CREATE TABLE `heroBanners` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(255) NOT NULL,
	`subtitle` varchar(500),
	`imageUrl` text NOT NULL,
	`buttonText` varchar(100) DEFAULT 'Comprar Agora',
	`linkType` enum('product','category','url') DEFAULT 'url',
	`productId` int,
	`linkUrl` text,
	`active` int NOT NULL DEFAULT 1,
	`displayOrder` int NOT NULL DEFAULT 0,
	`startsAt` timestamp,
	`endsAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `heroBanners_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `productVariationOptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`variationTypeId` int NOT NULL,
	`productId` int NOT NULL,
	`value` varchar(100) NOT NULL,
	`priceModifier` int DEFAULT 0,
	`stock` int DEFAULT 0,
	`sku` varchar(100),
	`imageUrl` text,
	`displayOrder` int DEFAULT 0,
	`active` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `productVariationOptions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `productVariationTypes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`productId` int NOT NULL,
	`name` varchar(100) NOT NULL,
	`displayOrder` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `productVariationTypes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` DROP INDEX `users_openId_unique`;--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `name` text NOT NULL;--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `email` varchar(320) NOT NULL;--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `lastSignedIn` timestamp;--> statement-breakpoint
ALTER TABLE `orders` ADD `pagbankPixCode` text;--> statement-breakpoint
ALTER TABLE `orders` ADD `pagbankPixQrUrl` varchar(500);--> statement-breakpoint
ALTER TABLE `orders` ADD `shippingNumber` varchar(20);--> statement-breakpoint
ALTER TABLE `orders` ADD `shippingComplement` varchar(100);--> statement-breakpoint
ALTER TABLE `orders` ADD `shippingNeighborhood` varchar(100);--> statement-breakpoint
ALTER TABLE `orders` ADD `shippingCpf` varchar(20);--> statement-breakpoint
ALTER TABLE `products` ADD `productionDays` int DEFAULT 0;--> statement-breakpoint
ALTER TABLE `users` ADD `passwordHash` varchar(255) NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `active` int DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `emailVerified` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `resetPasswordToken` varchar(255);--> statement-breakpoint
ALTER TABLE `users` ADD `resetPasswordExpires` timestamp;--> statement-breakpoint
ALTER TABLE `users` ADD CONSTRAINT `users_email_unique` UNIQUE(`email`);--> statement-breakpoint
ALTER TABLE `users` DROP COLUMN `openId`;--> statement-breakpoint
ALTER TABLE `users` DROP COLUMN `loginMethod`;