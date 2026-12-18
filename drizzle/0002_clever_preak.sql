ALTER TABLE `orderItems` ADD `customization` text;--> statement-breakpoint
ALTER TABLE `products` ADD `customizable` int DEFAULT 0;--> statement-breakpoint
ALTER TABLE `products` ADD `customizationFields` text;