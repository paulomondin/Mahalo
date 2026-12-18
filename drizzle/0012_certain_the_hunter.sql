ALTER TABLE `stockMovements` MODIFY COLUMN `type` enum('pdv_sale','online_order','pdv_reversal','adjustment') NOT NULL;--> statement-breakpoint
ALTER TABLE `stockMovements` ADD `orderId` int;