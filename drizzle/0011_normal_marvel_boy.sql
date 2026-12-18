CREATE TABLE `pdvSaleItems` (
	`id` int AUTO_INCREMENT NOT NULL,
	`saleId` int NOT NULL,
	`productId` int NOT NULL,
	`productName` varchar(255) NOT NULL,
	`productImage` text,
	`quantity` int NOT NULL,
	`unitPrice` int NOT NULL,
	`subtotal` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `pdvSaleItems_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `pdvSales` (
	`id` int AUTO_INCREMENT NOT NULL,
	`saleNumber` varchar(50) NOT NULL,
	`status` enum('completed','cancelled') NOT NULL DEFAULT 'completed',
	`subtotal` int NOT NULL,
	`discount` int NOT NULL DEFAULT 0,
	`total` int NOT NULL,
	`paymentMethod` varchar(30) NOT NULL,
	`amountReceived` int,
	`changeAmount` int NOT NULL DEFAULT 0,
	`customerName` varchar(255),
	`customerPhone` varchar(20),
	`notes` text,
	`sellerId` int NOT NULL,
	`cancelledAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `pdvSales_id` PRIMARY KEY(`id`),
	CONSTRAINT `pdvSales_saleNumber_unique` UNIQUE(`saleNumber`)
);
--> statement-breakpoint
CREATE TABLE `stockMovements` (
	`id` int AUTO_INCREMENT NOT NULL,
	`productId` int NOT NULL,
	`pdvSaleId` int,
	`type` enum('pdv_sale','pdv_reversal','adjustment') NOT NULL,
	`quantity` int NOT NULL,
	`stockBefore` int NOT NULL,
	`stockAfter` int NOT NULL,
	`notes` text,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `stockMovements_id` PRIMARY KEY(`id`)
);
