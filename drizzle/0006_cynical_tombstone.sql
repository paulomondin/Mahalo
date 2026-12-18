CREATE TABLE `shippingRates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`type` varchar(50) NOT NULL,
	`basePrice` int NOT NULL,
	`pricePerKg` int NOT NULL,
	`estimatedDays` int NOT NULL,
	`freeShippingThreshold` int,
	`active` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `shippingRates_id` PRIMARY KEY(`id`)
);
